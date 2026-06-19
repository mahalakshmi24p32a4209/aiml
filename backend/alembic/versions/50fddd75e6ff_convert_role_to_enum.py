"""convert_role_to_enum

Revision ID: 50fddd75e6ff
Revises: a087b18ced83
Create Date: 2026-06-15 16:09:21.917851

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '50fddd75e6ff'
down_revision: Union[str, None] = 'a087b18ced83'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create the enum type in the database
    user_role = sa.Enum('student', 'faculty', 'admin', name='user_role')
    user_role.create(op.get_bind(), checkfirst=True)
    
    # Alter the column using the custom enum type with USING cast
    op.execute("ALTER TABLE users ALTER COLUMN role TYPE user_role USING role::user_role")


def downgrade() -> None:
    # Alter column back to VARCHAR(50)
    op.alter_column('users', 'role',
               existing_type=sa.Enum('student', 'faculty', 'admin', name='user_role'),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False)
    
    # Drop the enum type
    user_role = sa.Enum('student', 'faculty', 'admin', name='user_role')
    user_role.drop(op.get_bind(), checkfirst=True)
