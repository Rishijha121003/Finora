"""Remove deprecated savings-goal fields (target_amount, target_date) from scheduled_commitments

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-10-02 22:20:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'b2c3d4e5f6a7'
down_revision: Union[str, Sequence[str], None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table('scheduled_commitments') as batch_op:
        batch_op.drop_column('target_amount')
        batch_op.drop_column('target_date')


def downgrade() -> None:
    with op.batch_alter_table('scheduled_commitments') as batch_op:
        batch_op.add_column(sa.Column('target_amount', sa.Numeric(precision=12, scale=2), nullable=True))
        batch_op.add_column(sa.Column('target_date', sa.Date(), nullable=True))
