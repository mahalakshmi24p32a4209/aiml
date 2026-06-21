"""add_audience_targeting_to_resources_and_announcements

Revision ID: 20260620001
Revises: 99b71157ed86
Create Date: 2026-06-20 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '20260620001'
down_revision: Union[str, None] = '99b71157ed86'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add target_type column to resources table with default value 'all' (backward compatible)
    op.add_column('resources', sa.Column('target_type', sa.String(length=50), nullable=False, server_default='all'))
    
    # Add target_type column to announcements table with default value 'all' (backward compatible)
    op.add_column('announcements', sa.Column('target_type', sa.String(length=50), nullable=False, server_default='all'))
    
    # Create resource_targets table
    op.create_table('resource_targets',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('resource_id', sa.UUID(), nullable=False),
        sa.Column('class_id', sa.UUID(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['class_id'], ['classes.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['resource_id'], ['resources.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_resource_targets_id'), 'resource_targets', ['id'], unique=False)
    op.create_index('idx_resource_targets_resource', 'resource_targets', ['resource_id'], unique=False)
    op.create_index('idx_resource_targets_class', 'resource_targets', ['class_id'], unique=False)
    
    # Create announcement_targets table
    op.create_table('announcement_targets',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('announcement_id', sa.UUID(), nullable=False),
        sa.Column('class_id', sa.UUID(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['announcement_id'], ['announcements.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['class_id'], ['classes.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_announcement_targets_id'), 'announcement_targets', ['id'], unique=False)
    op.create_index('idx_announcement_targets_announcement', 'announcement_targets', ['announcement_id'], unique=False)
    op.create_index('idx_announcement_targets_class', 'announcement_targets', ['class_id'], unique=False)
    
    # Add index for target_type on resources
    op.create_index('idx_resources_target_type', 'resources', ['target_type'], unique=False)
    
    # Add index for target_type on announcements
    op.create_index('idx_announcements_target_type', 'announcements', ['target_type'], unique=False)


def downgrade() -> None:
    # Drop indexes
    op.drop_index('idx_announcements_target_type', table_name='announcements')
    op.drop_index('idx_resources_target_type', table_name='resources')
    op.drop_index('idx_announcement_targets_class', table_name='announcement_targets')
    op.drop_index('idx_announcement_targets_announcement', table_name='announcement_targets')
    op.drop_index(op.f('ix_announcement_targets_id'), table_name='announcement_targets')
    op.drop_index('idx_resource_targets_class', table_name='resource_targets')
    op.drop_index('idx_resource_targets_resource', table_name='resource_targets')
    op.drop_index(op.f('ix_resource_targets_id'), table_name='resource_targets')
    
    # Drop tables
    op.drop_table('announcement_targets')
    op.drop_table('resource_targets')
    
    # Drop columns
    op.drop_column('announcements', 'target_type')
    op.drop_column('resources', 'target_type')
