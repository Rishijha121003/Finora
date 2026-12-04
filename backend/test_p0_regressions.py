import os
import uuid
import datetime
from decimal import Decimal
import pytest

os.environ["JWT_SECRET"] = "p0_regression_secret_key_testing_1234567890"
os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.main import app
from app.models.user import User
from app.models.account import Account
from app.models.transaction import Transaction
from app.models.commitment import ScheduledCommitment
from app.models.budget import Budget
from app.models.category import Category
from app.services.forecast_service import ForecastService, advance_date_by_cadence, generate_commitment_occurrences

client = TestClient(app)


def setup_in_memory_db():
    engine = create_engine("sqlite:///:memory:")
    Session = sessionmaker(bind=engine)
    Base.metadata.create_all(bind=engine)
    return Session()


def test_quarterly_and_annually_cadence_advancement():
    """Verify QUARTERLY and ANNUALLY cadences advance correctly and preserve anchor days."""
    d1 = datetime.date(2026, 1, 31)
    # Quarterly advances by 3 months (Jan 31 -> Apr 30, since April has 30 days)
    q1 = advance_date_by_cadence(d1, "QUARTERLY", anchor_day=31)
    assert q1 == datetime.date(2026, 4, 30)

    # Next quarter from Apr 30 with anchor 31 -> Jul 31 (July has 31 days, anchor preserved!)
    q2 = advance_date_by_cadence(q1, "QUARTERLY", anchor_day=31)
    assert q2 == datetime.date(2026, 7, 31)

    # Annually advances by 1 year
    a1 = advance_date_by_cadence(d1, "ANNUALLY", anchor_day=31)
    assert a1 == datetime.date(2027, 1, 31)

    y1 = advance_date_by_cadence(d1, "YEARLY", anchor_day=31)
    assert y1 == datetime.date(2027, 1, 31)


def test_commitment_occurrences_quarterly_and_annually():
    """Verify commitment occurrence generation supports QUARTERLY and ANNUALLY."""
    start_d = datetime.date(2026, 9, 1)
    end_d = datetime.date(2026, 10, 1)

    c_quarterly = ScheduledCommitment(
        id=str(uuid.uuid4()),
        user_id="u1",
        name="Quarterly Insurance",
        amount=Decimal("3000.00"),
        direction="EXPENSE",
        cadence="QUARTERLY",
        next_due_date=datetime.date(2026, 9, 15),
        is_active=True,
    )
    c_annual = ScheduledCommitment(
        id=str(uuid.uuid4()),
        user_id="u1",
        name="Annual Domain Fee",
        amount=Decimal("1200.00"),
        direction="EXPENSE",
        cadence="ANNUALLY",
        next_due_date=datetime.date(2026, 9, 20),
        is_active=True,
    )

    occurrences = generate_commitment_occurrences([c_quarterly, c_annual], start_d, end_d)
    assert len(occurrences) == 2
    names = [o["name"] for o in occurrences]
    assert "Quarterly Insurance" in names
    assert "Annual Domain Fee" in names


def test_safe_spending_capacity_bounded_by_global_lowest_point():
    """
    Test bug fix: when income arrives, safe spending capacity MUST NOT exceed
    the discretionary amount at the global lowest point across the 30 days.
    """
    db = setup_in_memory_db()
    today = datetime.date(2026, 9, 1)

    # User with ₹2,000 buffer
    user = User(
        id=str(uuid.uuid4()),
        name="Test Capacity",
        email="capacity@test.com",
        password_hash="pwd",
        safety_buffer=Decimal("2000.00"),
    )
    # Account with ₹10,000 starting balance
    acc = Account(
        id=str(uuid.uuid4()),
        user_id=user.id,
        name="Bank",
        account_type="BANK",
        opening_balance=Decimal("10000.00"),
    )
    db.add_all([user, acc])
    db.commit()

    # Commitments:
    # Day 10: Income of ₹3,000
    # Day 20: Big Expense of ₹12,000
    # Baseline flow:
    # Day 0: 10,000
    # Day 10 (Income): 13,000
    # Day 20 (Expense): 1,000
    # Lowest point = 1,000 on Day 20.
    # Buffer = 2,000.
    # Since lowest point (1,000) < buffer (2,000), safe spending capacity MUST BE ZERO!
    c_inc = ScheduledCommitment(
        id=str(uuid.uuid4()),
        user_id=user.id,
        account_id=acc.id,
        name="Client Payout",
        amount=Decimal("3000.00"),
        direction="INCOME",
        cadence="MONTHLY",
        next_due_date=today + datetime.timedelta(days=10),
        is_active=True,
    )
    c_exp = ScheduledCommitment(
        id=str(uuid.uuid4()),
        user_id=user.id,
        account_id=acc.id,
        name="Major Equipment Bill",
        amount=Decimal("12000.00"),
        direction="EXPENSE",
        cadence="MONTHLY",
        next_due_date=today + datetime.timedelta(days=20),
        is_active=True,
    )
    db.add_all([c_inc, c_exp])
    db.commit()

    forecast = ForecastService.get_forecast(user.id, db, current_date=today)
    assert forecast.lowest_point.amount == Decimal("1000.00")
    # Buffer is 2000, lowest is 1000 -> breach -> capacity must be 0!
    assert forecast.safe_spending_capacity.amount == Decimal("0.00")
    assert "breaches your safety buffer" in forecast.safe_spending_capacity.message.lower()


def test_month_scoped_budgets_spending_and_coexistence():
    """Verify budget spending is strictly scoped to YYYY-MM and budgets for different months coexist."""
    # 1. Register a test user
    uid = str(uuid.uuid4())[:8]
    reg_res = client.post(
        "/api/v1/auth/register",
        json={"name": "Budget User", "email": f"budget_{uid}@test.com", "password": "Password123!", "currency_code": "INR"},
    )
    assert reg_res.status_code == 201
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Create an Account
    acc_res = client.post(
        "/api/v1/accounts",
        json={"name": "Checking", "account_type": "BANK", "opening_balance": 50000.00},
        headers=headers,
    )
    assert acc_res.status_code == 201
    acc_id = acc_res.json()["id"]

    # 3. Create a Category
    cat_res = client.post(
        "/api/v1/categories",
        json={"name": f"Food_{uid}", "type": "EXPENSE"},
        headers=headers,
    )
    assert cat_res.status_code == 201
    cat_id = cat_res.json()["id"]

    # 4. Add transactions in different months:
    # Aug 2026: ₹1,500
    # Sep 2026: ₹3,200
    tx1 = client.post(
        "/api/v1/transactions",
        json={"account_id": acc_id, "category_id": cat_id, "amount": 1500.00, "type": "EXPENSE", "transaction_date": "2026-08-15"},
        headers=headers,
    )
    assert tx1.status_code == 201

    tx2 = client.post(
        "/api/v1/transactions",
        json={"account_id": acc_id, "category_id": cat_id, "amount": 3200.00, "type": "EXPENSE", "transaction_date": "2026-09-10"},
        headers=headers,
    )
    assert tx2.status_code == 201

    # 5. Create August 2026 Budget: ₹5,000 limit
    b_aug = client.post(
        "/api/v1/budgets",
        json={"category_id": cat_id, "amount": 5000.00, "month": "2026-08"},
        headers=headers,
    )
    assert b_aug.status_code == 201
    aug_data = b_aug.json()
    assert aug_data["month"] == "2026-08"
    assert aug_data["current_spend"] == "1500.00"
    assert aug_data["remaining_budget"] == "3500.00"

    # 6. Create September 2026 Budget: ₹6,000 limit
    b_sep = client.post(
        "/api/v1/budgets",
        json={"category_id": cat_id, "amount": 6000.00, "month": "2026-09"},
        headers=headers,
    )
    assert b_sep.status_code == 201
    sep_data = b_sep.json()
    assert sep_data["month"] == "2026-09"
    assert sep_data["current_spend"] == "3200.00"
    assert sep_data["remaining_budget"] == "2800.00"

    # 7. Verify both budgets coexist independently!
    all_budgets = client.get("/api/v1/budgets", headers=headers).json()
    months = [b["month"] for b in all_budgets if b["category_id"] == cat_id]
    assert "2026-08" in months
    assert "2026-09" in months

    # 8. Query by month filter
    aug_filtered = client.get("/api/v1/budgets?month=2026-08", headers=headers).json()
    assert len(aug_filtered) == 1
    assert aug_filtered[0]["month"] == "2026-08"
    assert aug_filtered[0]["current_spend"] == "1500.00"


def test_commitment_schema_accepts_quarterly_and_annually():
    """Verify POST /api/v1/commitments accepts QUARTERLY and ANNUALLY without 422 error."""
    uid = str(uuid.uuid4())[:8]
    reg_res = client.post(
        "/api/v1/auth/register",
        json={"name": "Commit Tester", "email": f"commit_{uid}@test.com", "password": "Password123!", "currency_code": "INR"},
    )
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res_q = client.post(
        "/api/v1/commitments",
        json={
            "name": "Gym Quarterly",
            "amount": 4500.00,
            "direction": "EXPENSE",
            "cadence": "QUARTERLY",
            "next_due_date": "2026-10-01",
        },
        headers=headers,
    )
    assert res_q.status_code == 201, res_q.text
    assert res_q.json()["cadence"] == "QUARTERLY"

    res_a = client.post(
        "/api/v1/commitments",
        json={
            "name": "Cloud Hosting Annual",
            "amount": 9000.00,
            "direction": "EXPENSE",
            "cadence": "ANNUALLY",
            "next_due_date": "2026-12-01",
        },
        headers=headers,
    )
    assert res_a.status_code == 201, res_a.text
    assert res_a.json()["cadence"] == "ANNUALLY"


def test_monthly_end_of_month_cadence_anchoring():
    """Verify monthly recurring cadence does not permanently degrade when crossing shorter months."""
    jan_31 = datetime.date(2026, 1, 31)
    anchor = 31

    # Jan 31 -> Feb 28
    feb = advance_date_by_cadence(jan_31, "MONTHLY", anchor_day=anchor)
    assert feb == datetime.date(2026, 2, 28)

    # Feb 28 -> Mar 31 (recovers anchor day 31)
    mar = advance_date_by_cadence(feb, "MONTHLY", anchor_day=anchor)
    assert mar == datetime.date(2026, 3, 31)

    # Mar 31 -> Apr 30
    apr = advance_date_by_cadence(mar, "MONTHLY", anchor_day=anchor)
    assert apr == datetime.date(2026, 4, 30)

    # Apr 30 -> May 31 (recovers anchor day 31)
    may = advance_date_by_cadence(apr, "MONTHLY", anchor_day=anchor)
    assert may == datetime.date(2026, 5, 31)

    # Test occurrence generation preserves anchor across the window
    c = ScheduledCommitment(
        id=str(uuid.uuid4()),
        user_id="u_anchor",
        name="Month End Bill",
        amount=Decimal("1000.00"),
        direction="EXPENSE",
        cadence="MONTHLY",
        next_due_date=datetime.date(2026, 1, 31),
        is_active=True,
    )
    # Project across Feb to Apr 2026
    occs = generate_commitment_occurrences([c], datetime.date(2026, 2, 1), datetime.date(2026, 4, 30))
    occ_dates = [o["date"] for o in occs]
    assert occ_dates == [
        datetime.date(2026, 2, 28),
        datetime.date(2026, 3, 31),
        datetime.date(2026, 4, 30),
    ]

