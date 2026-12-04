"""
Finora 3.0 Centralized Financial Balance Service

Single authoritative source of truth for account balances and combined financial position.
Calculates balances using exact Decimal precision and eliminates N+1 query loops
via grouped SQL aggregations.
"""
from decimal import Decimal
from datetime import date
from typing import Dict, Iterable, Optional, List

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.account import Account
from app.models.transaction import Transaction
from app.models.transfer import Transfer


def get_account_balance(
    account: Account,
    db: Session,
    as_of_date: Optional[date] = None,
) -> Decimal:
    """
    Calculate the authoritative balance of a single account.
    Formula: opening_balance + income - expense + incoming_transfers - outgoing_transfers
    """
    # 1. Income
    inc_q = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
        Transaction.account_id == account.id,
        Transaction.type == "INCOME",
    )
    # 2. Expense
    exp_q = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
        Transaction.account_id == account.id,
        Transaction.type == "EXPENSE",
    )
    # 3. Incoming transfers
    trans_in_q = db.query(func.coalesce(func.sum(Transfer.amount), 0)).filter(
        Transfer.to_account_id == account.id,
    )
    # 4. Outgoing transfers
    trans_out_q = db.query(func.coalesce(func.sum(Transfer.amount), 0)).filter(
        Transfer.from_account_id == account.id,
    )

    if as_of_date is not None:
        inc_q = inc_q.filter(Transaction.transaction_date <= as_of_date)
        exp_q = exp_q.filter(Transaction.transaction_date <= as_of_date)
        trans_in_q = trans_in_q.filter(Transfer.transfer_date <= as_of_date)
        trans_out_q = trans_out_q.filter(Transfer.transfer_date <= as_of_date)

    inc = Decimal(str(inc_q.scalar() or 0))
    exp = Decimal(str(exp_q.scalar() or 0))
    t_in = Decimal(str(trans_in_q.scalar() or 0))
    t_out = Decimal(str(trans_out_q.scalar() or 0))
    opening = Decimal(str(account.opening_balance or 0))

    return (opening + inc - exp + t_in - t_out).quantize(Decimal("0.01"))


def get_user_account_balances(
    user_id: str,
    db: Session,
    as_of_date: Optional[date] = None,
) -> Dict[str, Decimal]:
    """
    Compute balances for all non-archived accounts of a user in batch (2 queries total).
    Returns a dict mapping account_id -> Decimal current_balance.
    """
    accounts = (
        db.query(Account)
        .filter(Account.user_id == user_id, Account.is_archived == False)
        .all()
    )
    if not accounts:
        return {}

    account_map = {acc.id: Decimal(str(acc.opening_balance or 0)) for acc in accounts}
    account_ids = list(account_map.keys())

    # 1. Aggregate transactions by (account_id, type)
    tx_q = (
        db.query(
            Transaction.account_id,
            Transaction.type,
            func.coalesce(func.sum(Transaction.amount), 0).label("total"),
        )
        .filter(
            Transaction.user_id == user_id,
            Transaction.account_id.in_(account_ids),
        )
    )
    if as_of_date is not None:
        tx_q = tx_q.filter(Transaction.transaction_date <= as_of_date)

    tx_totals = tx_q.group_by(Transaction.account_id, Transaction.type).all()

    for acc_id, tx_type, total in tx_totals:
        dec_total = Decimal(str(total or 0))
        if acc_id in account_map:
            if tx_type == "INCOME":
                account_map[acc_id] += dec_total
            elif tx_type == "EXPENSE":
                account_map[acc_id] -= dec_total

    # 2. Incoming transfers
    tr_in_q = (
        db.query(
            Transfer.to_account_id,
            func.coalesce(func.sum(Transfer.amount), 0).label("total"),
        )
        .filter(
            Transfer.user_id == user_id,
            Transfer.to_account_id.in_(account_ids),
        )
    )
    if as_of_date is not None:
        tr_in_q = tr_in_q.filter(Transfer.transfer_date <= as_of_date)
    for acc_id, total in tr_in_q.group_by(Transfer.to_account_id).all():
        if acc_id in account_map:
            account_map[acc_id] += Decimal(str(total or 0))

    # 3. Outgoing transfers
    tr_out_q = (
        db.query(
            Transfer.from_account_id,
            func.coalesce(func.sum(Transfer.amount), 0).label("total"),
        )
        .filter(
            Transfer.user_id == user_id,
            Transfer.from_account_id.in_(account_ids),
        )
    )
    if as_of_date is not None:
        tr_out_q = tr_out_q.filter(Transfer.transfer_date <= as_of_date)
    for acc_id, total in tr_out_q.group_by(Transfer.from_account_id).all():
        if acc_id in account_map:
            account_map[acc_id] -= Decimal(str(total or 0))

    return {k: v.quantize(Decimal("0.01")) for k, v in account_map.items()}


def get_combined_balance(
    user_id: str,
    db: Session,
    as_of_date: Optional[date] = None,
) -> Decimal:
    """
    Compute total combined balance across all active accounts of a user.
    Transfers between user accounts cancel out to zero.
    Combined Balance = sum(opening_balance) + sum(INCOME) - sum(EXPENSE)
    """
    account_balances = get_user_account_balances(user_id, db, as_of_date=as_of_date)
    total = sum(account_balances.values(), Decimal("0.00"))
    return total.quantize(Decimal("0.01"))
