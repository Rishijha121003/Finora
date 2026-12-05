import datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, Field


class ForecastEventItem(BaseModel):
    date: datetime.date
    name: str
    direction: str  # INCOME or EXPENSE
    amount: Decimal
    projected_balance: Decimal
    commitment_id: Optional[str] = None
    is_hypothetical: bool = False


class ForecastLowestPoint(BaseModel):
    amount: Decimal
    date: datetime.date
    event_name: Optional[str] = None
    cause_explanation: str


class ForecastRunway(BaseModel):
    status: str  # SAFE, TIGHT, CRITICAL
    days_to_boundary: Optional[int] = None
    boundary_date: Optional[datetime.date] = None
    boundary_type: str  # SAFETY_BUFFER or ZERO
    message: str


class SafeSpendingCapacity(BaseModel):
    amount: Decimal
    next_income_date: Optional[datetime.date] = None
    next_income_amount: Optional[Decimal] = None
    safety_buffer_applied: Decimal
    message: str


class ForecastResponse(BaseModel):
    horizon_days: int = 30
    current_combined_balance: Decimal
    safety_buffer: Decimal
    events: List[ForecastEventItem]
    lowest_point: ForecastLowestPoint
    runway: ForecastRunway
    safe_spending_capacity: SafeSpendingCapacity
    explanations: List[str]


class AffordabilityCheckRequest(BaseModel):
    amount: Decimal = Field(..., gt=0, decimal_places=2, description="Proposed purchase amount")
    date: datetime.date = Field(..., description="Proposed date of the purchase")
    category_id: Optional[str] = None
    note: Optional[str] = None


class AffordabilityCheckResponse(BaseModel):
    status: str  # SAFE, TIGHT, AT_RISK
    can_afford: bool
    proposed_amount: Decimal
    proposed_date: datetime.date
    baseline_lowest_point: ForecastLowestPoint
    hypothetical_lowest_point: ForecastLowestPoint
    lowest_balance_delta: Decimal
    safety_buffer: Decimal
    consequence_summary: str
    budget_impact: Optional[str] = None
