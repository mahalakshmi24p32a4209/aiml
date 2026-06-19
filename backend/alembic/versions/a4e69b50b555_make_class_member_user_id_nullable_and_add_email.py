"""make_class_member_user_id_nullable_and_add_email

Revision ID: a4e69b50b555
Revises: 6dc11464b962
Create Date: 2026-06-15 20:15:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'a4e69b50b555'
down_revision = '6dc11464b962'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. Add email column as nullable first to allow backfilling
    op.add_column('class_members', sa.Column('email', sa.String(length=255), nullable=True))
    
    # 2. Backfill email addresses from users table
    op.execute(
        "UPDATE class_members "
        "SET email = users.email "
        "FROM users "
        "WHERE class_members.user_id = users.id"
    )
    
    # For databases that don't support FROM in UPDATE (like SQLite in dev environments)
    # We can write a fallback, but Neon is PostgreSQL so the FROM query works perfectly.
    
    # 3. Make email column non-nullable
    op.alter_column('class_members', 'email', nullable=False)
    
    # 4. Make user_id column nullable
    op.alter_column('class_members', 'user_id', nullable=True)


def downgrade() -> None:
    # 1. Remove rows with null user_id since they can't exist when user_id is non-nullable
    op.execute("DELETE FROM class_members WHERE user_id IS NULL")
    
    # 2. Make user_id non-nullable
    op.alter_column('class_members', 'user_id', nullable=False)
    
    # 3. Drop email column
    op.drop_column('class_members', 'email')
