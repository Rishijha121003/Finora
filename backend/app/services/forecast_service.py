"""
Finora 3.0 Deterministic 30-Day Forward Forecast & Affordability Engine

Converts authoritative current balance plus active scheduled commitments into
a bounded 30-day event-based projection. Evaluates Runway, Buffer-Safe Spending Capacity,
and powers ephemeral 'Can I Afford This?' decisions.
"""
import calendar
from datetime import date, timedelta
from decimal import Decimal
from typing import Dict, List, Optional, Tuple

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.commitment import ScheduledCommitment
from app.models.budget import Budget
from app.models.transaction import Transaction
from app.models.user import User
from app.schemas.forecast import (
    AffordabilityCheckResponse,
    ForecastEventItem,
    ForecastLowestPoint,
    ForecastResponse,
    ForecastRunway,
    SafeSpendingCapacity,
)
from app.services.balance_service import get_combined_balance

HORIZON_DAYS = 30


def advance_date_by_cadence(current_d: date, cadence: str, anchor_day: Optional[int] = None) -> date:
    cadence = cadence.upper()
    anchor = anchor_day if anchor_day is not None else current_d.day

    if cadence == "DAILY":
        return current_d + timedelta(days=1)
    elif cadence == "WEEKLY":
        return current_d + timedelta(days=7)
    elif cadence == "BIWEEKLY":
        return current_d + timedelta(days=14)
    elif cadence == "MONTHLY":
        total_months = current_d.year * 12 + (current_d.month - 1) + 1
        new_year = total_months // 12
        new_month = (total_months % 12) + 1
        max_day = calendar.monthrange(new_year, new_month)[1]
        return date(new_year, new_month, min(anchor, max_day))
    elif cadence == "QUARTERLY":
        total_months = current_d.year * 12 + (current_d.month - 1) + 3
        new_year = total_months // 12
        new_month = (total_months % 12) + 1
        max_day = calendar.monthrange(new_year, new_month)[1]
        return date(new_year, new_month, min(anchor, max_day))
    elif cadence in ("ANNUALLY", "YEARLY"):
        new_year = current_d.year + 1
        max_day = calendar.monthrange(new_year, current_d.month)[1]
        return date(new_year, current_d.month, min(anchor, max_day))
    return current_d


def generate_commitment_occurrences(
    commitments: List[ScheduledCommitment],
    start_date: date,
    end_date: date,
) -> List[dict]:
    """
    Generate all occurrences of active commitments that fall within [start_date, end_date].
    """
    occurrences = []

    for c in commitments:
        if not c.is_active:
            continue

        cadence = (c.cadence or "MONTHLY").upper()
        curr_d = c.next_due_date
        anchor_day = c.next_due_date.day

        # If overdue and ONCE, place it at start_date as immediate obligation
        if curr_d < start_date:
            if cadence == "ONCE":
                curr_d = start_date
            else:
                # Advance recurring commitment until >= start_date
                while curr_d < start_date:
                    next_step = advance_date_by_cadence(curr_d, cadence, anchor_day=anchor_day)
                    if next_step <= curr_d:
                        break
                    curr_d = next_step

        # Project occurrences within window
        while curr_d <= end_date:
            occurrences.append({
                "date": curr_d,
                "name": c.name,
                "direction": c.direction.upper(),
                "amount": Decimal(str(c.amount)),
                "commitment_id": c.id,
                "is_hypothetical": False,
            })
            if cadence == "ONCE":
                break
            next_step = advance_date_by_cadence(curr_d, cadence, anchor_day=anchor_day)
            if next_step <= curr_d:
                break
            curr_d = next_step

    return occurrences


def compute_projection(
    starting_balance: Decimal,
    occurrences: List[dict],
    start_date: date,
    end_date: date,
    safety_buffer: Decimal,
) -> Tuple[List[ForecastEventItem], ForecastLowestPoint, ForecastRunway, SafeSpendingCapacity, List[str]]:
    """
    Pure deterministic projection calculation given a starting balance and a list of occurrences.
    """
    # Sort occurrences:
    # 1. Date ascending
    # 2. INCOME before EXPENSE so same-day income cushions expenses
    def sort_key(item):
        type_order = 0 if item["direction"] == "INCOME" else 1
        return (item["date"], type_order)

    sorted_occurrences = sorted(occurrences, key=sort_key)

    running_balance = starting_balance
    event_items: List[ForecastEventItem] = []

    lowest_amount = starting_balance
    lowest_date = start_date
    lowest_event_name = "Current Position"
    lowest_cause = "Starting balance"

    # Track runway boundaries
    buffer_breached_date: Optional[date] = None
    zero_breached_date: Optional[date] = None

    if starting_balance < 0 and zero_breached_date is None:
        zero_breached_date = start_date
    if starting_balance < safety_buffer and buffer_breached_date is None:
        buffer_breached_date = start_date

    # Find next expected income
    next_income_date: Optional[date] = None
    next_income_amount: Optional[Decimal] = None
    min_balance_before_income = starting_balance

    for occ in sorted_occurrences:
        d = occ["date"]
        amt = occ["amount"]
        direction = occ["direction"]

        if direction == "INCOME":
            running_balance += amt
            if next_income_date is None and d >= start_date:
                next_income_date = d
                next_income_amount = amt
        else:
            running_balance -= amt

        event_items.append(
            ForecastEventItem(
                date=d,
                name=occ["name"],
                direction=direction,
                amount=amt,
                projected_balance=running_balance.quantize(Decimal("0.01")),
                commitment_id=occ.get("commitment_id"),
                is_hypothetical=occ.get("is_hypothetical", False),
            )
        )

        # Track lowest point
        if running_balance < lowest_amount:
            lowest_amount = running_balance
            lowest_date = d
            lowest_event_name = occ["name"]
            lowest_cause = f"Payment for {occ['name']} ({'-' if direction == 'EXPENSE' else '+'}{amt})"

        # Track before next income
        if next_income_date is None:
            if running_balance < min_balance_before_income:
                min_balance_before_income = running_balance

        # Track runway breaches
        if running_balance < safety_buffer and buffer_breached_date is None:
            buffer_breached_date = d
        if running_balance < Decimal("0.00") and zero_breached_date is None:
            zero_breached_date = d

    lowest_point = ForecastLowestPoint(
        amount=lowest_amount.quantize(Decimal("0.01")),
        date=lowest_date,
        event_name=lowest_event_name,
        cause_explanation=lowest_cause,
    )

    # Runway determination
    if zero_breached_date is not None:
        days = max(0, (zero_breached_date - start_date).days)
        runway = ForecastRunway(
            status="CRITICAL",
            days_to_boundary=days,
            boundary_date=zero_breached_date,
            boundary_type="ZERO",
            message=f"Projected balance enters a deficit on {zero_breached_date.strftime('%b %d')} ({days} days from today).",
        )
    elif buffer_breached_date is not None:
        days = max(0, (buffer_breached_date - start_date).days)
        runway = ForecastRunway(
            status="TIGHT",
            days_to_boundary=days,
            boundary_date=buffer_breached_date,
            boundary_type="SAFETY_BUFFER",
            message=f"Projected balance dips below your safety buffer of {safety_buffer:.2f} on {buffer_breached_date.strftime('%b %d')}.",
        )
    else:
        runway = ForecastRunway(
            status="SAFE",
            days_to_boundary=HORIZON_DAYS,
            boundary_date=None,
            boundary_type="SAFETY_BUFFER",
            message=f"Projected to stay above your safety buffer throughout the 30-day horizon.",
        )

    # Safe spending capacity strictly bounded by lowest projected balance across the full horizon
    discretionary_at_lowest = max(Decimal("0.00"), lowest_amount - safety_buffer)

    if next_income_date is not None:
        discretionary_before_income = max(Decimal("0.00"), min_balance_before_income - safety_buffer)
        effective_capacity = min(discretionary_before_income, discretionary_at_lowest)
        if effective_capacity == Decimal("0.00") and lowest_amount < safety_buffer:
            capacity_msg = (
                f"You have no safe discretionary spending capacity. Your projected lowest balance "
                f"({lowest_amount:.2f}) breaches your safety buffer of {safety_buffer:.2f}."
            )
        else:
            capacity_msg = (
                f"You can safely spend up to {effective_capacity:.2f} before your next income on "
                f"{next_income_date.strftime('%b %d')} while preserving your safety buffer."
            )
    else:
        effective_capacity = discretionary_at_lowest
        if effective_capacity == Decimal("0.00") and lowest_amount < safety_buffer:
            capacity_msg = (
                f"No upcoming income in 30 days and projected lowest balance ({lowest_amount:.2f}) "
                f"breaches your safety buffer of {safety_buffer:.2f}."
            )
        else:
            capacity_msg = (
                f"No upcoming income scheduled in next 30 days. You have {effective_capacity:.2f} "
                f"of safe discretionary capacity above your buffer."
            )

    safe_capacity = SafeSpendingCapacity(
        amount=effective_capacity.quantize(Decimal("0.01")),
        next_income_date=next_income_date,
        next_income_amount=next_income_amount,
        safety_buffer_applied=safety_buffer,
        message=capacity_msg,
    )

    # Explanations
    explanations = []
    if not event_items:
        explanations.append(
            "Projection is based strictly on your current balance. No future commitments have been scheduled yet."
        )
    else:
        explanations.append(
            f"Your current position is {starting_balance:.2f}. Across {len(event_items)} scheduled events over the next 30 days, "
            f"your lowest projected point will be {lowest_amount:.2f} on {lowest_date.strftime('%b %d')}."
        )
        if lowest_amount < safety_buffer:
            explanations.append(
                f"Your balance reaches {lowest_amount:.2f}, breaching your desired safety buffer of {safety_buffer:.2f}."
            )
        if next_income_date:
            explanations.append(
                f"Next expected income of {next_income_amount:.2f} arrives on {next_income_date.strftime('%b %d')}."
            )

    return event_items, lowest_point, runway, safe_capacity, explanations


class ForecastService:
    @staticmethod
    def get_forecast(
        user_id: str,
        db: Session,
        current_date: Optional[date] = None,
    ) -> ForecastResponse:
        today = current_date or date.today()
        end_date = today + timedelta(days=HORIZON_DAYS)

        user = db.query(User).filter(User.id == user_id).first()
        safety_buffer = Decimal(str(user.safety_buffer or 0)) if user else Decimal("0.00")

        current_balance = get_combined_balance(user_id, db)

        commitments = (
            db.query(ScheduledCommitment)
            .filter(
                ScheduledCommitment.user_id == user_id,
                ScheduledCommitment.is_active == True,
            )
            .all()
        )

        occurrences = generate_commitment_occurrences(commitments, today, end_date)

        events, lowest_point, runway, safe_capacity, explanations = compute_projection(
            starting_balance=current_balance,
            occurrences=occurrences,
            start_date=today,
            end_date=end_date,
            safety_buffer=safety_buffer,
        )

        return ForecastResponse(
            horizon_days=HORIZON_DAYS,
            current_combined_balance=current_balance,
            safety_buffer=safety_buffer,
            events=events,
            lowest_point=lowest_point,
            runway=runway,
            safe_spending_capacity=safe_capacity,
            explanations=explanations,
        )

    @staticmethod
    def check_affordability(
        user_id: str,
        amount: Decimal,
        proposed_date: date,
        category_id: Optional[str],
        db: Session,
    ) -> AffordabilityCheckResponse:
        """
        Evaluate hypothetical purchase with EPHEMERAL projection.
        PERSISTS NOTHING TO THE DATABASE.
        """
        today = date.today()
        end_date = today + timedelta(days=HORIZON_DAYS)

        user = db.query(User).filter(User.id == user_id).first()
        safety_buffer = Decimal(str(user.safety_buffer or 0)) if user else Decimal("0.00")

        current_balance = get_combined_balance(user_id, db)

        commitments = (
            db.query(ScheduledCommitment)
            .filter(
                ScheduledCommitment.user_id == user_id,
                ScheduledCommitment.is_active == True,
            )
            .all()
        )

        # 1. Baseline occurrences
        base_occurrences = generate_commitment_occurrences(commitments, today, end_date)

        _, baseline_lowest, _, _, _ = compute_projection(
            starting_balance=current_balance,
            occurrences=base_occurrences,
            start_date=today,
            end_date=end_date,
            safety_buffer=safety_buffer,
        )

        # 2. Hypothetical occurrences (inject proposed expense event on proposed_date)
        hypothetical_event = {
            "date": proposed_date,
            "name": "Proposed Purchase",
            "direction": "EXPENSE",
            "amount": amount,
            "commitment_id": None,
            "is_hypothetical": True,
        }
        hypo_occurrences = list(base_occurrences) + [hypothetical_event]

        _, hypo_lowest, hypo_runway, _, _ = compute_projection(
            starting_balance=current_balance,
            occurrences=hypo_occurrences,
            start_date=today,
            end_date=end_date,
            safety_buffer=safety_buffer,
        )

        delta = (hypo_lowest.amount - baseline_lowest.amount).quantize(Decimal("0.01"))

        # Status & Decision
        if hypo_lowest.amount < Decimal("0.00"):
            status = "AT_RISK"
            can_afford = False
            consequence = (
                f"Spending {amount:.2f} on {proposed_date.strftime('%b %d')} will plunge your projected balance "
                f"into a deficit of {hypo_lowest.amount:.2f} on {hypo_lowest.date.strftime('%b %d')}. "
                f"This decision puts your upcoming commitments at risk."
            )
        elif hypo_lowest.amount < safety_buffer:
            status = "TIGHT"
            can_afford = True
            consequence = (
                f"Spending {amount:.2f} on {proposed_date.strftime('%b %d')} reduces your lowest balance from "
                f"{baseline_lowest.amount:.2f} to {hypo_lowest.amount:.2f} on {hypo_lowest.date.strftime('%b %d')}. "
                f"You can afford this, but it will dip into your safety buffer ({safety_buffer:.2f})."
            )
        else:
            status = "SAFE"
            can_afford = True
            consequence = (
                f"Spending {amount:.2f} on {proposed_date.strftime('%b %d')} is completely safe. "
                f"Your lowest projected balance will remain healthy at {hypo_lowest.amount:.2f} on {hypo_lowest.date.strftime('%b %d')}."
            )

        # Optional budget impact check
        budget_impact = None
        if category_id:
            budget = (
                db.query(Budget)
                .filter(
                    Budget.user_id == user_id,
                    Budget.category_id == category_id,
                )
                .first()
            )
            if budget:
                # current spend in current month
                now = date.today()
                spent = db.query(func.coalesce(func.sum(Transaction.amount), 0)).filter(
                    Transaction.user_id == user_id,
                    Transaction.category_id == category_id,
                    Transaction.type == "EXPENSE",
                    Transaction.transaction_date >= now.replace(day=1),
                ).scalar() or 0
                spent_dec = Decimal(str(spent))
                new_projected_spend = spent_dec + amount
                limit_dec = Decimal(str(budget.amount))
                if new_projected_spend > limit_dec:
                    budget_impact = (
                        f"Category budget warning: This purchase will increase monthly category spending to "
                        f"{new_projected_spend:.2f}, exceeding your budget limit of {limit_dec:.2f}."
                    )

        return AffordabilityCheckResponse(
            status=status,
            can_afford=can_afford,
            proposed_amount=amount,
            proposed_date=proposed_date,
            baseline_lowest_point=baseline_lowest,
            hypothetical_lowest_point=hypo_lowest,
            lowest_balance_delta=delta,
            safety_buffer=safety_buffer,
            consequence_summary=consequence,
            budget_impact=budget_impact,
        )
