import os
import uuid
import datetime
from decimal import Decimal
import pytest

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure test DB
os.environ["JWT_SECRET"] = "test_secret_for_balance_service_testing_key_12345"
from app.database import Base
from app.models.user import User
from app.models.account import Account
from app.models.transaction import Transaction
from app.models.transfer import Transfer
from app.models.category import Category
from app.services.balance_service import (
    get_account_balance,
    get_user_account_balances,
    get_combined_balance,
)

# In-memory SQLite for fast isolated unit testing
engine = create_engine("sqlite:///:memory:")
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base.metadata.create_all(bind=engine)


def test_balance_service_precision_and_isolation():
    db = TestingSessionLocal()
    try:
        # Create User A
        user_a = User(
            id=str(uuid.uuid4()),
            name="Alice",
            email="alice@test.com",
            password_hash="hash",
            safety_buffer=Decimal("2000.00"),
        )
        # Create User B
        user_b = User(
            id=str(uuid.uuid4()),
            name="Bob",
            email="bob@test.com",
            password_hash="hash",
            safety_buffer=Decimal("0.00"),
        )
        db.add_all([user_a, user_b])
        db.commit()

        # User A Accounts
        acc_bank = Account(
            id=str(uuid.uuid4()),
            user_id=user_a.id,
            name="HDFC Bank",
            account_type="BANK",
            opening_balance=Decimal("10000.00"),
        )
        acc_cash = Account(
            id=str(uuid.uuid4()),
            user_id=user_a.id,
            name="Wallet Cash",
            account_type="CASH",
            opening_balance=Decimal("1500.50"),
        )

        # User B Account
        acc_b = Account(
            id=str(uuid.uuid4()),
            user_id=user_b.id,
            name="Bob SBI",
            account_type="BANK",
            opening_balance=Decimal("5000.00"),
        )
        db.add_all([acc_bank, acc_cash, acc_b])
        db.commit()

        # Categories
        cat_salary = Category(id=str(uuid.uuid4()), name="Salary", type="INCOME", is_system=True)
        cat_food = Category(id=str(uuid.uuid4()), name="Food", type="EXPENSE", is_system=True)
        db.add_all([cat_salary, cat_food])
        db.commit()

        today = datetime.date.today()

        # User A Transactions
        tx1 = Transaction(
            id=str(uuid.uuid4()),
            user_id=user_a.id,
            account_id=acc_bank.id,
            type="INCOME",
            amount=Decimal("50000.75"),
            transaction_date=today,
            category_id=cat_salary.id,
        )
        tx2 = Transaction(
            id=str(uuid.uuid4()),
            user_id=user_a.id,
            account_id=acc_cash.id,
            type="EXPENSE",
            amount=Decimal("450.25"),
            transaction_date=today,
            category_id=cat_food.id,
        )
        # User B Transaction (should never affect User A)
        tx_b = Transaction(
            id=str(uuid.uuid4()),
            user_id=user_b.id,
            account_id=acc_b.id,
            type="EXPENSE",
            amount=Decimal("9999.00"),
            transaction_date=today,
            category_id=cat_food.id,
        )
        db.add_all([tx1, tx2, tx_b])
        db.commit()

        # User A Transfer: ₹2,000 from Bank to Cash
        tr1 = Transfer(
            id=str(uuid.uuid4()),
            user_id=user_a.id,
            from_account_id=acc_bank.id,
            to_account_id=acc_cash.id,
            amount=Decimal("2000.00"),
            transfer_date=today,
        )
        db.add(tr1)
        db.commit()

        # Calculate Individual Balances
        # acc_bank: 10000.00 + 50000.75 (income) - 2000.00 (outgoing transfer) = 58000.75
        bal_bank = get_account_balance(acc_bank, db)
        assert bal_bank == Decimal("58000.75"), f"Expected 58000.75, got {bal_bank}"

        # acc_cash: 1500.50 - 450.25 (expense) + 2000.00 (incoming transfer) = 3050.25
        bal_cash = get_account_balance(acc_cash, db)
        assert bal_cash == Decimal("3050.25"), f"Expected 3050.25, got {bal_cash}"

        # Batch Balances
        batch_bals = get_user_account_balances(user_a.id, db)
        assert batch_bals[acc_bank.id] == Decimal("58000.75")
        assert batch_bals[acc_cash.id] == Decimal("3050.25")
        assert acc_b.id not in batch_bals

        # Combined Balance for User A:
        # 58000.75 + 3050.25 = 61051.00
        # Opening (10000 + 1500.50) + Income (50000.75) - Expense (450.25) = 61051.00
        combined = get_combined_balance(user_a.id, db)
        assert combined == Decimal("61051.00"), f"Expected 61051.00, got {combined}"

        # Verify User B is completely isolated
        bal_b = get_account_balance(acc_b, db)
        assert bal_b == Decimal("-4999.00")  # 5000 - 9999
        assert get_combined_balance(user_b.id, db) == Decimal("-4999.00")

        print("test_balance_service_precision_and_isolation PASSED! ✅")
    finally:
        db.close()


if __name__ == "__main__":
    test_balance_service_precision_and_isolation()
