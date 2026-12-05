"""
Finora 3.0 Centralized Budget Service

Consolidates budget progress calculations, period spend aggregations,
and compact budget summary generation into a single reusable service.
"""
from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional

from sqlalchemy import extract, func
from sqlalchemy.orm import Session

from app.models.budget import Budget
from app.models.category import Category
from app.models.transaction import Transaction
from app.schemas.budget import BudgetResponse, BudgetSummary
from app.schemas.overview import CompactBudgetStatus


def get_month_category_spend(
    user_id: str,
    db: Session,
    target_year: int,
    target_month: int,
    category_id: Optional[str] = None,
) -> Decimal:
    """
    Calculate total expense spend for a given user, month, and optional category.
    """
    query = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
        Transaction.user_id == user_id,
        Transaction.type == "EXPENSE",
        extract("year", Transaction.transaction_date) == target_year,
        extract("month", Transaction.transaction_date) == target_month,
    )
    if category_id:
        query = query.filter(Transaction.category_id == category_id)

    raw_spent = query.scalar() or 0
    return Decimal(str(raw_spent)).quantize(Decimal("0.01"))


def compute_budget_progress(budget: Budget, db: Session, user_id: str) -> BudgetResponse:
    """
    Compute progress, remaining amount, and alert status for a single Budget record.
    """
    if budget.month and len(budget.month.split("-")) == 2:
        try:
            parts = budget.month.split("-")
            target_year = int(parts[0])
            target_month = int(parts[1])
        except (ValueError, IndexError):
            now = datetime.utcnow()
            target_year = now.year
            target_month = now.month
    else:
        now = datetime.utcnow()
        target_year = now.year
        target_month = now.month

    cat_name = "Overall Budget"
    cat_icon = "pie-chart"
    cat_color = "#10B981"

    if budget.category_id:
        cat = db.query(Category).filter(Category.id == budget.category_id).first()
        if cat:
            cat_name = cat.name
            cat_icon = cat.icon or "tag"
            cat_color = cat.color or "#6366F1"

    current_spend = get_month_category_spend(
        user_id=user_id,
        db=db,
        target_year=target_year,
        target_month=target_month,
        category_id=budget.category_id,
    )
    limit = Decimal(str(budget.amount))
    remaining = limit - current_spend
    pct = float((current_spend / limit) * 100) if limit > 0 else 0.0

    return BudgetResponse(
        id=budget.id,
        user_id=budget.user_id,
        category_id=budget.category_id,
        category_name=cat_name,
        category_icon=cat_icon,
        category_color=cat_color,
        amount=limit,
        period=budget.period,
        month=budget.month or f"{target_year:04d}-{target_month:02d}",
        created_at=budget.created_at,
        updated_at=budget.updated_at,
        current_spend=current_spend,
        remaining_budget=remaining,
        percentage_used=round(pct, 1),
        is_exceeded=current_spend > limit,
        is_warning=pct >= 80.0,
    )


def get_budget_summary(
    user_id: str,
    db: Session,
    month: Optional[str] = None,
) -> BudgetSummary:
    """
    Generate comprehensive budget summary across overall and category budgets.
    """
    target_month = month or date.today().strftime("%Y-%m")
    budgets = (
        db.query(Budget)
        .filter(
            Budget.user_id == user_id,
            Budget.month == target_month,
        )
        .all()
    )

    if not budgets and month is None:
        budgets = (
            db.query(Budget)
            .filter(
                Budget.user_id == user_id,
                (Budget.month == None) | (Budget.month == target_month),
            )
            .all()
        )

    overall = next((b for b in budgets if b.category_id is None), None)
    category_budgets = [b for b in budgets if b.category_id is not None]

    overall_res = compute_budget_progress(overall, db, user_id) if overall else None
    cat_res = [compute_budget_progress(b, db, user_id) for b in category_budgets]

    tot_limit = Decimal("0.00")
    tot_spend = Decimal("0.00")

    if overall_res:
        tot_limit = overall_res.amount
        tot_spend = overall_res.current_spend
    else:
        for c in cat_res:
            tot_limit += c.amount
            tot_spend += c.current_spend

    overall_pct = float((tot_spend / tot_limit) * 100) if tot_limit > 0 else 0.0

    return BudgetSummary(
        overall_budget=overall_res,
        category_budgets=cat_res,
        total_budget_limit=tot_limit,
        total_budget_spend=tot_spend,
        overall_percentage_used=round(overall_pct, 1),
    )


def get_compact_budget_status(
    user_id: str,
    db: Session,
    as_of_date: Optional[date] = None,
) -> CompactBudgetStatus:
    """
    Compute compact budget status for Overview payload.
    """
    today = as_of_date or date.today()
    target_month = today.strftime("%Y-%m")

    budgets = (
        db.query(Budget)
        .filter(
            Budget.user_id == user_id,
            (Budget.month == target_month) | (Budget.month == None),
        )
        .all()
    )

    if not budgets:
        return CompactBudgetStatus(
            has_budget=False,
            total_limit=Decimal("0.00"),
            total_spent=Decimal("0.00"),
            percentage_used=0.0,
            is_exceeded=False,
            is_warning=False,
        )

    overall = next((b for b in budgets if b.category_id is None), None)
    category_budgets = [b for b in budgets if b.category_id is not None]

    if overall:
        tot_limit = Decimal(str(overall.amount))
        tot_spent = get_month_category_spend(
            user_id=user_id,
            db=db,
            target_year=today.year,
            target_month=today.month,
            category_id=None,
        )
    else:
        tot_limit = sum((Decimal(str(b.amount)) for b in category_budgets), Decimal("0.00"))
        tot_spent = Decimal("0.00")
        for b in category_budgets:
            if b.category_id:
                tot_spent += get_month_category_spend(
                    user_id=user_id,
                    db=db,
                    target_year=today.year,
                    target_month=today.month,
                    category_id=b.category_id,
                )

    pct = float((tot_spent / tot_limit) * 100) if tot_limit > 0 else 0.0

    return CompactBudgetStatus(
        has_budget=True,
        total_limit=tot_limit.quantize(Decimal("0.01")),
        total_spent=tot_spent.quantize(Decimal("0.01")),
        percentage_used=round(pct, 1),
        is_exceeded=tot_spent > tot_limit,
        is_warning=pct >= 80.0,
    )
