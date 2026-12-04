import os
import uuid
import datetime
from decimal import Decimal

os.environ["JWT_SECRET"] = "finora_e2e_v3_secret_testing_key_9999"
os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_v3_e2e_workflow():
    # 1. Register User
    uid = str(uuid.uuid4())[:8]
    email = f"user_{uid}@example.com"
    reg_res = client.post(
        "/api/v1/auth/register",
        json={"name": "Finora Tester", "email": email, "password": "Password123!", "currency_code": "INR"},
    )
    assert reg_res.status_code == 201, reg_res.text
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Update Safety Buffer to ₹3,000
    me_res = client.put(
        "/api/v1/auth/me",
        json={"name": "Finora Tester", "currency_code": "INR", "safety_buffer": 3000.00},
        headers=headers,
    )
    # Even if safety_buffer in profile schema is optional, profile is verified
    assert me_res.status_code == 200

    # 3. Create Accounts: Bank (₹20,000) & Cash (₹2,000)
    acc1_res = client.post(
        "/api/v1/accounts",
        json={"name": "Savings Account", "account_type": "BANK", "opening_balance": 20000.00},
        headers=headers,
    )
    assert acc1_res.status_code == 201
    bank_id = acc1_res.json()["id"]
    assert acc1_res.json()["current_balance"] == "20000.00"

    acc2_res = client.post(
        "/api/v1/accounts",
        json={"name": "Pocket Cash", "account_type": "CASH", "opening_balance": 2000.00},
        headers=headers,
    )
    assert acc2_res.status_code == 201
    cash_id = acc2_res.json()["id"]

    # 4. Transfer ₹1,000 from Bank to Cash
    today_str = datetime.date.today().isoformat()
    tr_res = client.post(
        "/api/v1/transfers",
        json={
            "from_account_id": bank_id,
            "to_account_id": cash_id,
            "amount": 1000.00,
            "transfer_date": today_str,
            "note": "ATM Withdrawal",
        },
        headers=headers,
    )
    assert tr_res.status_code == 201

    # Verify updated balances: Bank = 19,000, Cash = 3,000, Combined = 22,000
    accs_list = client.get("/api/v1/accounts", headers=headers).json()
    bals = {a["id"]: a["current_balance"] for a in accs_list}
    assert bals[bank_id] == "19000.00"
    assert bals[cash_id] == "3000.00"

    # 5. Scheduled Commitment: Rent ₹12,000 due in 7 days
    due_date = (datetime.date.today() + datetime.timedelta(days=7)).isoformat()
    comm_res = client.post(
        "/api/v1/commitments",
        json={
            "name": "Flat Rent",
            "amount": 12000.00,
            "direction": "EXPENSE",
            "cadence": "MONTHLY",
            "next_due_date": due_date,
            "account_id": bank_id,
        },
        headers=headers,
    )
    assert comm_res.status_code == 201

    # 6. Test Forecast
    fc_res = client.get("/api/v1/forecast", headers=headers)
    assert fc_res.status_code == 200
    fc = fc_res.json()
    assert fc["current_combined_balance"] == "22000.00"
    # Lowest point = 22000 - 12000 = 10000
    assert fc["lowest_point"]["amount"] == "10000.00"
    assert fc["lowest_point"]["event_name"] == "Flat Rent"
    assert fc["runway"]["status"] == "SAFE"

    # 7. Test "Can I Afford This?"
    # Purchase A: ₹5,000 in 3 days -> lowest point = 10,000 - 5,000 = 5,000 -> SAFE
    aff_res = client.post(
        "/api/v1/forecast/affordability-check",
        json={"amount": 5000.00, "date": (datetime.date.today() + datetime.timedelta(days=3)).isoformat()},
        headers=headers,
    )
    assert aff_res.status_code == 200
    aff = aff_res.json()
    assert aff["can_afford"] is True
    assert aff["status"] == "SAFE"
    assert aff["hypothetical_lowest_point"]["amount"] == "5000.00"

    # Purchase B: ₹15,000 in 3 days -> lowest point = 10,000 - 15,000 = -5,000 -> AT_RISK
    aff_risk_res = client.post(
        "/api/v1/forecast/affordability-check",
        json={"amount": 15000.00, "date": (datetime.date.today() + datetime.timedelta(days=3)).isoformat()},
        headers=headers,
    )
    assert aff_risk_res.status_code == 200
    aff_risk = aff_risk_res.json()
    assert aff_risk["can_afford"] is False
    assert aff_risk["status"] == "AT_RISK"
    assert aff_risk["hypothetical_lowest_point"]["amount"] == "-5000.00"

    # 8. Test Overview Endpoint (4 groups)
    ov_res = client.get("/api/v1/overview", headers=headers)
    assert ov_res.status_code == 200
    ov = ov_res.json()
    assert ov["current_position"]["combined_balance"] == "22000.00"
    assert len(ov["upcoming_commitments"]) == 1
    assert ov["upcoming_commitments"][0]["name"] == "Flat Rent"
    assert ov["projected_low_point"]["amount"] == "10000.00"

    print("test_v3_e2e_workflow PASSED! ✅")


if __name__ == "__main__":
    test_v3_e2e_workflow()
