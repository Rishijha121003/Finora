from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.account import Account
from app.models.transaction import Transaction
from app.models.transfer import Transfer
from app.models.user import User
from app.routers.deps import get_current_user
from app.schemas.account import (
    AccountCreate,
    AccountResponse,
    AccountSummaryResponse,
    AccountUpdate,
)
from app.schemas.transfer import TransferCreate, TransferResponse
from app.services.balance_service import (
    get_account_balance,
    get_user_account_balances,
)

router = APIRouter(prefix="/accounts", tags=["Accounts"])


@router.get("", response_model=list[AccountResponse])
def get_accounts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    accounts = (
        db.query(Account)
        .filter(
            Account.user_id == current_user.id,
            Account.is_archived == False,
        )
        .order_by(Account.created_at.asc())
        .all()
    )

    balances = get_user_account_balances(current_user.id, db)

    result = []
    for account in accounts:
        result.append(
            AccountResponse(
                id=account.id,
                user_id=account.user_id,
                name=account.name,
                account_type=account.account_type,
                opening_balance=account.opening_balance,
                current_balance=balances.get(account.id, Decimal("0.00")),
                is_archived=account.is_archived,
                created_at=account.created_at,
                updated_at=account.updated_at,
            )
        )
    return result


@router.post("", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def create_account(
    account_in: AccountCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = Account(
        user_id=current_user.id,
        name=account_in.name.strip(),
        account_type=account_in.account_type.upper(),
        opening_balance=account_in.opening_balance,
        is_archived=False,
    )
    db.add(account)
    db.commit()
    db.refresh(account)

    return AccountResponse(
        id=account.id,
        user_id=account.user_id,
        name=account.name,
        account_type=account.account_type,
        opening_balance=account.opening_balance,
        current_balance=get_account_balance(account, db),
        is_archived=account.is_archived,
        created_at=account.created_at,
        updated_at=account.updated_at,
    )


@router.get("/summary", response_model=list[AccountSummaryResponse])
def get_account_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    accounts = (
        db.query(Account)
        .filter(
            Account.user_id == current_user.id,
            Account.is_archived == False,
        )
        .all()
    )

    account_ids = [acc.id for acc in accounts]
    inc_map = {}
    exp_map = {}

    if account_ids:
        tx_totals = (
            db.query(
                Transaction.account_id,
                Transaction.type,
                func.coalesce(func.sum(Transaction.amount), 0).label("total"),
            )
            .filter(
                Transaction.user_id == current_user.id,
                Transaction.account_id.in_(account_ids),
            )
            .group_by(Transaction.account_id, Transaction.type)
            .all()
        )
        for acc_id, tx_type, total in tx_totals:
            dec_total = Decimal(str(total or 0))
            if tx_type == "INCOME":
                inc_map[acc_id] = dec_total
            elif tx_type == "EXPENSE":
                exp_map[acc_id] = dec_total

    balances = get_user_account_balances(current_user.id, db)
    result = []
    for account in accounts:
        result.append(
            AccountSummaryResponse(
                account_id=account.id,
                account_name=account.name,
                account_type=account.account_type,
                income=inc_map.get(account.id, Decimal("0.00")),
                expense=exp_map.get(account.id, Decimal("0.00")),
                current_balance=balances.get(account.id, Decimal("0.00")),
            )
        )

    return result


@router.get("/{account_id}", response_model=AccountResponse)
def get_account(
    account_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = (
        db.query(Account)
        .filter(
            Account.id == account_id,
            Account.user_id == current_user.id,
        )
        .first()
    )
    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found.",
        )

    return AccountResponse(
        id=account.id,
        user_id=account.user_id,
        name=account.name,
        account_type=account.account_type,
        opening_balance=account.opening_balance,
        current_balance=get_account_balance(account, db),
        is_archived=account.is_archived,
        created_at=account.created_at,
        updated_at=account.updated_at,
    )


@router.put("/{account_id}", response_model=AccountResponse)
@router.patch("/{account_id}", response_model=AccountResponse)
def update_account(
    account_id: str,
    account_in: AccountUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = (
        db.query(Account)
        .filter(
            Account.id == account_id,
            Account.user_id == current_user.id,
        )
        .first()
    )
    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found.",
        )

    if account_in.name is not None:
        account.name = account_in.name.strip()
    if account_in.account_type is not None:
        account.account_type = account_in.account_type.upper()

    db.commit()
    db.refresh(account)

    return AccountResponse(
        id=account.id,
        user_id=account.user_id,
        name=account.name,
        account_type=account.account_type,
        opening_balance=account.opening_balance,
        current_balance=get_account_balance(account, db),
        is_archived=account.is_archived,
        created_at=account.created_at,
        updated_at=account.updated_at,
    )


@router.delete("/{account_id}", status_code=status.HTTP_200_OK)
def delete_account(
    account_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = (
        db.query(Account)
        .filter(
            Account.id == account_id,
            Account.user_id == current_user.id,
        )
        .first()
    )
    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found.",
        )

    # Soft delete / archive
    account.is_archived = True
    db.commit()

    return {"message": "Account archived successfully.", "account_id": account_id}


@router.post("/{account_id}/transfers", response_model=TransferResponse, status_code=status.HTTP_201_CREATED)
def transfer_from_account(
    account_id: str,
    transfer_in: TransferCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.routers.transfers import execute_transfer
    transfer_in.from_account_id = account_id
    return execute_transfer(transfer_in, db, current_user)

