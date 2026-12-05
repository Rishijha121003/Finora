import datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel

from app.schemas.account import AccountResponse
from app.schemas.transaction import TransactionResponse


class CurrentPositionItem(BaseModel):
    combined_balance: Decimal
    currency_code: str
    account_count: int
    accounts: List[AccountResponse] = []


class UpcomingCommitmentItem(BaseModel):
    id: Optional[str] = None
    name: str
    direction: str  # INCOME or EXPENSE
    amount: Decimal
    date: datetime.date
    cadence: str


class ProjectedLowPointItem(BaseModel):
    amount: Decimal
    date: datetime.date
    event_name: Optional[str] = None
    cause_explanation: str
    safety_buffer: Decimal
    is_safe: bool


class CompactBudgetStatus(BaseModel):
    has_budget: bool
    total_limit: Decimal
    total_spent: Decimal
    percentage_used: float
    is_exceeded: bool
    is_warning: bool


class OverviewResponse(BaseModel):
    current_position: CurrentPositionItem
    upcoming_commitments: List[UpcomingCommitmentItem]
    projected_low_point: ProjectedLowPointItem
    budget_status: CompactBudgetStatus
    recent_transactions: List[TransactionResponse] = []
