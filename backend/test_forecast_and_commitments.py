import os
import uuid
import datetime
from decimal import Decimal
import pytest

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

os.environ["JWT_SECRET"] = "forecast_test_secret_key_1234567890"
from app.database import Base
from app.models.user import User
from app.models.account import Account
from app.models.transaction import Transaction
from app.models.commitment import ScheduledCommitment
from app.models.budget import Budget
from app.models.category import Category
from app.services.balance_service import get_combined_balance
from app.services.forecast_service import ForecastService, generate_commitment_occurrences

# In-memory test DB
engine = create_engine("sqlite:///:memory:")
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base.metadata.create_all(bind=engine)


def test_forecast_and_affordability_core():
    db = TestingSessionLocal()
    try:
        # Create user with ₹2,000 safety buffer
        user = User(
            id=str(uuid.uuid4()),
            name="Rishi",
            email="rishi@test.com",
            password_hash="hash",
            safety_buffer=Decimal("2000.00"),
        )
        db.add(user)
        db.commit()

        # Account with ₹10,000 opening balance
        acc = Account(
            id=str(uuid.uuid4()),
            user_id=user.id,
            name="Main Bank",
            account_type="BANK",
            opening_balance=Decimal("10000.00"),
        )
        db.add(acc)
        db.commit()

        today = datetime.date.today()

        # Add commitments:
        # 1. Rent: ₹5,000 due in 5 days (EXPENSE)
        # 2. Freelance: ₹8,000 due in 10 days (INCOME)
        # 3. Gadget EMI: ₹6,000 due in 15 days (EXPENSE)
        c_rent = ScheduledCommitment(
            id=str(uuid.uuid4()),
            user_id=user.id,
            account_id=acc.id,
            name="Apartment Rent",
            amount=Decimal("5000.00"),
            direction="EXPENSE",
            cadence="MONTHLY",
            next_due_date=today + datetime.timedelta(days=5),
        )
        c_income = ScheduledCommitment(
            id=str(uuid.uuid4()),
            user_id=user.id,
            account_id=acc.id,
            name="Client Payout",
            amount=Decimal("8000.00"),
            direction="INCOME",
            cadence="MONTHLY",
            next_due_date=today + datetime.timedelta(days=10),
        )
        c_emi = ScheduledCommitment(
            id=str(uuid.uuid4()),
            user_id=user.id,
            account_id=acc.id,
            name="Laptop EMI",
            amount=Decimal("6000.00"),
            direction="EXPENSE",
            cadence="MONTHLY",
            next_due_date=today + datetime.timedelta(days=15),
        )
        db.add_all([c_rent, c_income, c_emi])
        db.commit()

        # Baseline forecast:
        # Day 0: 10,000.00
        # Day 5 (Rent): 10,000 - 5,000 = 5,000.00
        # Day 10 (Income): 5,000 + 8,000 = 13,000.00
        # Day 15 (EMI): 13,000 - 6,000 = 7,000.00
        # Lowest Point should be ₹5,000.00 on Day 5!
        forecast = ForecastService.get_forecast(user.id, db, current_date=today)
        assert forecast.current_combined_balance == Decimal("10000.00")
        assert forecast.lowest_point.amount == Decimal("5000.00")
        assert forecast.lowest_point.date == today + datetime.timedelta(days=5)
        assert forecast.lowest_point.event_name == "Apartment Rent"

        # Safe spending capacity before next income (arrives on Day 10):
        # Min balance before income = ₹5,000 (after rent on day 5)
        # Safety buffer = ₹2,000
        # Capacity = 5,000 - 2,000 = ₹3,000.00
        assert forecast.safe_spending_capacity.amount == Decimal("3000.00")
        assert forecast.safe_spending_capacity.next_income_date == today + datetime.timedelta(days=10)

        # Runway status: lowest point 5,000 >= safety buffer 2,000 -> SAFE
        assert forecast.runway.status == "SAFE"

        # Count DB records before affordability check
        initial_tx_count = db.query(Transaction).count()
        initial_cm_count = db.query(ScheduledCommitment).count()

        # Case A: Affordability Check for small expense (₹2,000 on Day 3)
        # Day 0: 10,000
        # Day 3 (Hypo): 10,000 - 2,000 = 8,000
        # Day 5 (Rent): 8,000 - 5,000 = 3,000
        # Day 10 (Income): 3,000 + 8,000 = 11,000
        # Day 15 (EMI): 11,000 - 6,000 = 5,000
        # Lowest point = 3,000 >= buffer (2,000) -> SAFE
        res_safe = ForecastService.check_affordability(
            user_id=user.id,
            amount=Decimal("2000.00"),
            proposed_date=today + datetime.timedelta(days=3),
            category_id=None,
            db=db,
        )
        assert res_safe.status == "SAFE"
        assert res_safe.can_afford is True
        assert res_safe.hypothetical_lowest_point.amount == Decimal("3000.00")

        # Case B: Affordability Check for expense that enters safety buffer (₹3,500 on Day 3)
        # Lowest point = 5,000 - 3,500 = 1,500 (< buffer 2,000, but >= 0) -> TIGHT
        res_tight = ForecastService.check_affordability(
            user_id=user.id,
            amount=Decimal("3500.00"),
            proposed_date=today + datetime.timedelta(days=3),
            category_id=None,
            db=db,
        )
        assert res_tight.status == "TIGHT"
        assert res_tight.can_afford is True
        assert res_tight.hypothetical_lowest_point.amount == Decimal("1500.00")

        # Case C: Affordability Check for large expense (₹6,000 on Day 3)
        # Lowest point on Day 5 would be: 10,000 - 6,000 - 5,000 = -1,000 (< 0) -> AT_RISK
        res_risk = ForecastService.check_affordability(
            user_id=user.id,
            amount=Decimal("6000.00"),
            proposed_date=today + datetime.timedelta(days=3),
            category_id=None,
            db=db,
        )
        assert res_risk.status == "AT_RISK"
        assert res_risk.can_afford is False
        assert res_risk.hypothetical_lowest_point.amount == Decimal("-1000.00")

        # CRITICAL TEST: Verify NO records were persisted to DB during affordability checks!
        after_tx_count = db.query(Transaction).count()
        after_cm_count = db.query(ScheduledCommitment).count()
        assert after_tx_count == initial_tx_count == 0, "Security failure: Affordability check mutated Transaction ledger!"
        assert after_cm_count == initial_cm_count == 3, "Security failure: Affordability check mutated ScheduledCommitment table!"

        print("test_forecast_and_affordability_core PASSED! ✅")
    finally:
        db.close()


if __name__ == "__main__":
    test_forecast_and_affordability_core()
