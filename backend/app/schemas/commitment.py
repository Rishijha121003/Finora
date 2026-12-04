from datetime import date, datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field


class CommitmentCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    amount: Decimal = Field(..., gt=0, decimal_places=2)
    direction: str = Field(default="EXPENSE", pattern="^(INCOME|EXPENSE)$")
    cadence: str = Field(
        default="MONTHLY",
        pattern="^(ONCE|DAILY|WEEKLY|BIWEEKLY|MONTHLY|QUARTERLY|ANNUALLY|YEARLY)$",
    )
    next_due_date: date
    category_id: Optional[str] = None
    account_id: Optional[str] = None
    note: Optional[str] = None


class CommitmentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=150)
    amount: Optional[Decimal] = Field(None, gt=0, decimal_places=2)
    direction: Optional[str] = Field(None, pattern="^(INCOME|EXPENSE)$")
    cadence: Optional[str] = Field(
        None,
        pattern="^(ONCE|DAILY|WEEKLY|BIWEEKLY|MONTHLY|QUARTERLY|ANNUALLY|YEARLY)$",
    )
    next_due_date: Optional[date] = None
    category_id: Optional[str] = None
    account_id: Optional[str] = None
    is_active: Optional[bool] = None
    note: Optional[str] = None


class CommitmentResponse(BaseModel):
    id: str
    user_id: str
    name: str
    amount: Decimal
    direction: str
    cadence: str
    next_due_date: date
    category_id: Optional[str] = None
    category_name: Optional[str] = None
    account_id: Optional[str] = None
    account_name: Optional[str] = None
    is_active: bool
    note: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
