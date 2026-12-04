from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from typing import List, Optional
from decimal import Decimal
from datetime import datetime, date

from app.database import get_db
from app.models.user import User
from app.models.budget import Budget
from app.models.transaction import Transaction
from app.models.category import Category
from app.schemas.budget import BudgetCreate, BudgetUpdate, BudgetResponse, BudgetSummary
from app.routers.auth import get_current_user

from app.services.budget_service import (
    compute_budget_progress,
    get_budget_summary as get_consolidated_budget_summary,
)

router = APIRouter(prefix="/budgets", tags=["Budgets"])


@router.get("", response_model=List[BudgetResponse])
def get_user_budgets(
    month: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Budget).filter(Budget.user_id == current_user.id)
    if month:
        query = query.filter(Budget.month == month)
    budgets = query.all()
    return [compute_budget_progress(b, db, current_user.id) for b in budgets]


@router.get("/summary", response_model=BudgetSummary)
def get_budget_summary(
    month: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_consolidated_budget_summary(current_user.id, db, month=month)


@router.post("", response_model=BudgetResponse, status_code=status.HTTP_201_CREATED)
def create_or_update_budget(
    budget_in: BudgetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    target_month = budget_in.month or date.today().strftime("%Y-%m")

    if budget_in.category_id:
        cat = db.query(Category).filter(
            Category.id == budget_in.category_id,
            (Category.user_id == current_user.id) | (Category.is_system == True)
        ).first()
        if not cat:
            raise HTTPException(status_code=404, detail="Category not found")

    existing = db.query(Budget).filter(
        Budget.user_id == current_user.id,
        Budget.category_id == budget_in.category_id,
        Budget.month == target_month,
    ).first()

    if existing:
        existing.amount = budget_in.amount
        existing.period = budget_in.period or "MONTHLY"
        existing.month = target_month
        db.commit()
        db.refresh(existing)
        return compute_budget_progress(existing, db, current_user.id)

    new_budget = Budget(
        user_id=current_user.id,
        category_id=budget_in.category_id,
        amount=budget_in.amount,
        period=budget_in.period or "MONTHLY",
        month=target_month,
    )
    db.add(new_budget)
    db.commit()
    db.refresh(new_budget)
    return compute_budget_progress(new_budget, db, current_user.id)


@router.delete("/{budget_id}")
def delete_budget(
    budget_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    budget = db.query(Budget).filter(Budget.id == budget_id, Budget.user_id == current_user.id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")

    db.delete(budget)
    db.commit()
    return {"message": "Budget deleted successfully"}
