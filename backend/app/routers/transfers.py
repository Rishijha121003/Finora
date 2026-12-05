from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.account import Account
from app.models.transfer import Transfer
from app.models.user import User
from app.routers.deps import get_current_user
from app.schemas.transfer import TransferCreate, TransferResponse

router = APIRouter(prefix="/transfers", tags=["Transfers"])


def execute_transfer(
    transfer_in: TransferCreate,
    db: Session,
    current_user: User,
) -> TransferResponse:
    if transfer_in.from_account_id == transfer_in.to_account_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Source and destination accounts must be different.",
        )

    if transfer_in.amount <= Decimal("0.00"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Transfer amount must be strictly greater than zero.",
        )

    from_account = (
        db.query(Account)
        .filter(
            Account.id == transfer_in.from_account_id,
            Account.user_id == current_user.id,
            Account.is_archived == False,
        )
        .first()
    )

    to_account = (
        db.query(Account)
        .filter(
            Account.id == transfer_in.to_account_id,
            Account.user_id == current_user.id,
            Account.is_archived == False,
        )
        .first()
    )

    if not from_account or not to_account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found or unauthorized.",
        )

    # Atomic transfer creation
    transfer = Transfer(
        user_id=current_user.id,
        from_account_id=from_account.id,
        to_account_id=to_account.id,
        amount=transfer_in.amount,
        transfer_date=transfer_in.transfer_date,
        note=transfer_in.note,
    )

    db.add(transfer)
    db.commit()
    db.refresh(transfer)

    return TransferResponse(
        id=transfer.id,
        user_id=transfer.user_id,
        from_account_id=transfer.from_account_id,
        from_account_name=from_account.name,
        to_account_id=transfer.to_account_id,
        to_account_name=to_account.name,
        amount=transfer.amount,
        transfer_date=transfer.transfer_date,
        note=transfer.note,
        created_at=transfer.created_at,
    )


@router.get("", response_model=list[TransferResponse])
def get_transfers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    transfers = (
        db.query(Transfer)
        .filter(Transfer.user_id == current_user.id)
        .order_by(
            Transfer.transfer_date.desc(),
            Transfer.created_at.desc(),
        )
        .all()
    )

    return [
        TransferResponse(
            id=t.id,
            user_id=t.user_id,
            from_account_id=t.from_account_id,
            from_account_name=t.from_account.name if t.from_account else "Unknown",
            to_account_id=t.to_account_id,
            to_account_name=t.to_account.name if t.to_account else "Unknown",
            amount=t.amount,
            transfer_date=t.transfer_date,
            note=t.note,
            created_at=t.created_at,
        )
        for t in transfers
    ]


@router.post("", response_model=TransferResponse, status_code=status.HTTP_201_CREATED)
def create_transfer(
    transfer_in: TransferCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return execute_transfer(transfer_in, db, current_user)