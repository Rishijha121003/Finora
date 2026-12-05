"""Finora 3.0 foundation: scheduled commitments, safety buffer, and period budgeting

Revision ID: a1b2c3d4e5f6
Revises: 9a72b6c41205
Create Date: 2026-09-12 01:30:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = '9a72b6c41205'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add safety_buffer to users
    with op.batch_alter_table('users') as batch_op:
        batch_op.add_column(
            sa.Column('safety_buffer', sa.Numeric(precision=12, scale=2), server_default='0.00', nullable=False)
        )

    # 2. Add month to budgets and composite uniqueness
    with op.batch_alter_table('budgets') as batch_op:
        batch_op.add_column(sa.Column('month', sa.String(length=7), nullable=True))
        batch_op.create_index(batch_op.f('ix_budgets_month'), ['month'], unique=False)
        batch_op.create_unique_constraint('uq_budget_user_category_month', ['user_id', 'category_id', 'month'])

    # 3. Add transfer_reference to transactions
    with op.batch_alter_table('transactions') as batch_op:
        batch_op.add_column(sa.Column('transfer_reference', sa.String(length=36), nullable=True))
        batch_op.create_index(batch_op.f('ix_transactions_transfer_reference'), ['transfer_reference'], unique=False)

    # 4. Create scheduled_commitments table
    op.create_table(
        'scheduled_commitments',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('user_id', sa.String(length=36), nullable=False),
        sa.Column('name', sa.String(length=150), nullable=False),
        sa.Column('amount', sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column('direction', sa.String(length=10), server_default='EXPENSE', nullable=False),
        sa.Column('cadence', sa.String(length=20), server_default='MONTHLY', nullable=False),
        sa.Column('next_due_date', sa.Date(), nullable=False),
        sa.Column('category_id', sa.String(length=36), nullable=True),
        sa.Column('account_id', sa.String(length=36), nullable=True),
        sa.Column('target_amount', sa.Numeric(precision=12, scale=2), nullable=True),
        sa.Column('target_date', sa.Date(), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default='1', nullable=False),
        sa.Column('note', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['category_id'], ['categories.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['account_id'], ['accounts.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_scheduled_commitments_user_id'), 'scheduled_commitments', ['user_id'], unique=False)
    op.create_index(op.f('ix_scheduled_commitments_next_due_date'), 'scheduled_commitments', ['next_due_date'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_scheduled_commitments_next_due_date'), table_name='scheduled_commitments')
    op.drop_index(op.f('ix_scheduled_commitments_user_id'), table_name='scheduled_commitments')
    op.drop_table('scheduled_commitments')

    with op.batch_alter_table('transactions') as batch_op:
        batch_op.drop_index(batch_op.f('ix_transactions_transfer_reference'))
        batch_op.drop_column('transfer_reference')

    with op.batch_alter_table('budgets') as batch_op:
        batch_op.drop_constraint('uq_budget_user_category_month', type_='unique')
        batch_op.drop_index(batch_op.f('ix_budgets_month'))
        batch_op.drop_column('month')

    with op.batch_alter_table('users') as batch_op:
        batch_op.drop_column('safety_buffer')
