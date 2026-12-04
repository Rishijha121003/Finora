from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.deps import get_current_user
from app.schemas.forecast import (
    AffordabilityCheckRequest,
    AffordabilityCheckResponse,
    ForecastResponse,
)
from app.services.forecast_service import ForecastService

router = APIRouter(prefix="/forecast", tags=["Forecast"])


@router.get("", response_model=ForecastResponse)
def get_forecast(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return ForecastService.get_forecast(current_user.id, db)


@router.post("/affordability-check", response_model=AffordabilityCheckResponse)
def check_affordability(
    req: AffordabilityCheckRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return ForecastService.check_affordability(
        user_id=current_user.id,
        amount=req.amount,
        proposed_date=req.date,
        category_id=req.category_id,
        db=db,
    )
