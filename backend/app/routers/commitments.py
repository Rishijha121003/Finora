import uuid
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.database import get_db
from app.models.account import Account
from app.models.category import Category
from app.models.commitment import ScheduledCommitment
from app.models.user import User
from app.routers.deps import get_current_user
from app.schemas.commitment import (
    CommitmentCreate,
    CommitmentResponse,
    CommitmentUpdate,
)

router = APIRouter(prefix="/commitments", tags=["Scheduled Commitments"])


def serialize_commitment(c: ScheduledCommitment) -> CommitmentResponse:
    return CommitmentResponse(
        id=c.id,
        user_id=c.user_id,
        name=c.name,
        amount=c.amount,
        direction=c.direction,
        cadence=c.cadence,
        next_due_date=c.next_due_date,
        category_id=c.category_id,
        category_name=c.category.name if c.category else None,
        account_id=c.account_id,
        account_name=c.account.name if c.account else None,
        is_active=c.is_active,
        note=c.note,
        created_at=c.created_at,
        updated_at=c.updated_at,
    )


@router.get("", response_model=list[CommitmentResponse])
def get_commitments(
    active_only: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(ScheduledCommitment).filter(
        ScheduledCommitment.user_id == current_user.id
    )
    if active_only:
        query = query.filter(ScheduledCommitment.is_active == True)

    commitments = query.order_by(
        ScheduledCommitment.next_due_date.asc(),
        desc(ScheduledCommitment.created_at),
    ).all()

    return [serialize_commitment(c) for c in commitments]


@router.post("", response_model=CommitmentResponse, status_code=status.HTTP_201_CREATED)
def create_commitment(
    commitment_in: CommitmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Validate category if provided
    if commitment_in.category_id:
        cat = db.query(Category).filter(
            Category.id == commitment_in.category_id,
            (Category.user_id == current_user.id) | (Category.is_system == True),
        ).first()
        if not cat:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected category not found or unauthorized.",
            )

    # Validate account if provided
    if commitment_in.account_id:
        acc = db.query(Account).filter(
            Account.id == commitment_in.account_id,
            Account.user_id == current_user.id,
            Account.is_archived == False,
        ).first()
        if not acc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected account not found or unauthorized.",
            )

    commitment = ScheduledCommitment(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        name=commitment_in.name.strip(),
        amount=commitment_in.amount,
        direction=commitment_in.direction.upper(),
        cadence=commitment_in.cadence.upper(),
        next_due_date=commitment_in.next_due_date,
        category_id=commitment_in.category_id,
        account_id=commitment_in.account_id,
        is_active=True,
        note=commitment_in.note.strip() if commitment_in.note else None,
    )

    db.add(commitment)
    db.commit()
    db.refresh(commitment)

    return serialize_commitment(commitment)


@router.get("/{commitment_id}", response_model=CommitmentResponse)
def get_commitment(
    commitment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    commitment = db.query(ScheduledCommitment).filter(
        ScheduledCommitment.id == commitment_id,
        ScheduledCommitment.user_id == current_user.id,
    ).first()

    if not commitment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scheduled commitment not found.",
        )

    return serialize_commitment(commitment)


@router.patch("/{commitment_id}", response_model=CommitmentResponse)
@router.put("/{commitment_id}", response_model=CommitmentResponse)
def update_commitment(
    commitment_id: str,
    commitment_in: CommitmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    commitment = db.query(ScheduledCommitment).filter(
        ScheduledCommitment.id == commitment_id,
        ScheduledCommitment.user_id == current_user.id,
    ).first()

    if not commitment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scheduled commitment not found.",
        )

    if commitment_in.name is not None:
        commitment.name = commitment_in.name.strip()
    if commitment_in.amount is not None:
        commitment.amount = commitment_in.amount
    if commitment_in.direction is not None:
        commitment.direction = commitment_in.direction.upper()
    if commitment_in.cadence is not None:
        commitment.cadence = commitment_in.cadence.upper()
    if commitment_in.next_due_date is not None:
        commitment.next_due_date = commitment_in.next_due_date
    if commitment_in.category_id is not None:
        commitment.category_id = commitment_in.category_id
    if commitment_in.account_id is not None:
        commitment.account_id = commitment_in.account_id
    if commitment_in.is_active is not None:
        commitment.is_active = commitment_in.is_active
    if commitment_in.note is not None:
        commitment.note = commitment_in.note.strip() if commitment_in.note else None

    db.commit()
    db.refresh(commitment)

    return serialize_commitment(commitment)


@router.delete("/{commitment_id}", status_code=status.HTTP_200_OK)
def delete_commitment(
    commitment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    commitment = db.query(ScheduledCommitment).filter(
        ScheduledCommitment.id == commitment_id,
        ScheduledCommitment.user_id == current_user.id,
    ).first()

    if not commitment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scheduled commitment not found.",
        )

    db.delete(commitment)
    db.commit()

    return {"message": "Commitment deleted successfully.", "commitment_id": commitment_id}
