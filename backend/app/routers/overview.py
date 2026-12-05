from datetime import date, timedelta
from decimal import Decimal
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import desc, func, extract

from app.database import get_db
from app.models.account import Account
from app.models.budget import Budget
from app.models.category import Category
from app.models.commitment import ScheduledCommitment
from app.models.transaction import Transaction
from app.models.user import User
from app.routers.deps import get_current_user
from app.schemas.account import AccountResponse
from app.schemas.overview import (
    CompactBudgetStatus,
    CurrentPositionItem,
    OverviewResponse,
    ProjectedLowPointItem,
    UpcomingCommitmentItem,
)
from app.schemas.transaction import TransactionResponse
from app.services.balance_service import (
    get_account_balance,
    get_combined_balance,
    get_user_account_balances,
)
from app.services.forecast_service import (
    ForecastService,
    generate_commitment_occurrences,
)

from app.services.budget_service import get_compact_budget_status

router = APIRouter(prefix="/overview", tags=["Overview"])


@router.get("", response_model=OverviewResponse)
def get_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    today = date.today()
    user_id = current_user.id

    # 1. Authoritative 30-Day Forecast & Runway
    forecast = ForecastService.get_forecast(user_id, db, current_date=today)
    safety_buffer = Decimal(str(current_user.safety_buffer or 0))
    low_point = forecast.lowest_point
    is_safe = low_point.amount >= safety_buffer
    projected_low_point = ProjectedLowPointItem(
        amount=low_point.amount,
        date=low_point.date,
        event_name=low_point.event_name,
        cause_explanation=low_point.cause_explanation,
        safety_buffer=safety_buffer,
        is_safe=is_safe,
    )

    # 2. Upcoming Commitments (first 5 projected events from authoritative forecast)
    upcoming_commitments = [
        UpcomingCommitmentItem(
            id=evt.commitment_id,
            name=evt.name,
            direction=evt.direction,
            amount=evt.amount,
            date=evt.date,
            cadence="UPCOMING",
        )
        for evt in forecast.events[:5]
    ]

    # 3. Current Position
    accounts = (
        db.query(Account)
        .filter(
            Account.user_id == user_id,
            Account.is_archived == False,
        )
        .all()
    )
    balances = get_user_account_balances(user_id, db)
    account_responses = [
        AccountResponse(
            id=acc.id,
            user_id=acc.user_id,
            name=acc.name,
            account_type=acc.account_type,
            opening_balance=acc.opening_balance,
            current_balance=balances.get(acc.id, Decimal("0.00")),
            is_archived=acc.is_archived,
            created_at=acc.created_at,
            updated_at=acc.updated_at,
        )
        for acc in accounts
    ]
    current_position = CurrentPositionItem(
        combined_balance=forecast.current_combined_balance,
        currency_code=current_user.currency_code,
        account_count=len(accounts),
        accounts=account_responses,
    )

    # 4. Budget Status (compact summary from consolidated service)
    budget_status = get_compact_budget_status(user_id, db, as_of_date=today)

    # 5. Recent 5 Transactions
    recent_txs = (
        db.query(Transaction, Category, Account)
        .outerjoin(Category, Transaction.category_id == Category.id)
        .outerjoin(Account, Transaction.account_id == Account.id)
        .filter(Transaction.user_id == user_id)
        .order_by(
            desc(Transaction.transaction_date),
            desc(Transaction.created_at),
        )
        .limit(5)
        .all()
    )

    recent_responses = [
        TransactionResponse(
            id=tx.id,
            user_id=tx.user_id,
            category_id=tx.category_id,
            account_id=tx.account_id,
            account_name=acc.name if acc else None,
            category_name=cat.name if cat else "Uncategorized",
            category_icon=cat.icon if cat else "tag",
            category_color=cat.color if cat else "#3b82f6",
            type=tx.type,
            amount=tx.amount,
            transaction_date=tx.transaction_date,
            payment_method=tx.payment_method,
            note=tx.note,
            transfer_reference=tx.transfer_reference,
            created_at=tx.created_at,
        )
        for tx, cat, acc in recent_txs
    ]

    return OverviewResponse(
        current_position=current_position,
        upcoming_commitments=upcoming_commitments,
        projected_low_point=projected_low_point,
        budget_status=budget_status,
        recent_transactions=recent_responses,
    )
