"""
Compatibility wrapper delegating to Finora 3.0 Centralized Balance Service.
"""
from datetime import date
from decimal import Decimal
from typing import Iterable, Optional
from sqlalchemy.orm import Session

from app.models.account import Account
from app.services.balance_service import (
    get_account_balance,
    get_combined_balance,
    get_user_account_balances,
)


def calculate_account_balance(
    account: Account,
    db: Session,
    as_of_date: Optional[date] = None,
) -> Decimal:
    return get_account_balance(account, db, as_of_date=as_of_date)


def calculate_total_balance(
    accounts: Iterable[Account],
    db: Session,
    as_of_date: Optional[date] = None,
) -> Decimal:
    acc_list = list(accounts)
    if not acc_list:
        return Decimal("0.00")
    user_id = acc_list[0].user_id
    return get_combined_balance(user_id, db, as_of_date=as_of_date)
