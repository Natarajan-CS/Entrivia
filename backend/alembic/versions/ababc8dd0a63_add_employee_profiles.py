
"""add employee profiles

Revision ID: ababc8dd0a63
Revises: 43e46df8f618
Create Date: 2026-11-13 11:25:07.457307

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# Revision identifiers, used by Alembic.

revision: str = "ababc8dd0a63"

down_revision: Union[str, Sequence[str], None] = (
    "43e46df8f618"
)

branch_labels: Union[str, Sequence[str], None] = None

depends_on: Union[str, Sequence[str], None] = None


# ---------------------------------------------------------
# Upgrade
# ---------------------------------------------------------

def upgrade() -> None:
    """Upgrade schema."""

    # Step 1:
    # Create the composite unique constraint on users first.
    # This is required by the employee profile foreign key.

    op.create_unique_constraint(
        "uq_user_id_organization_id",
        "users",
        ["id", "organization_id"],
    )

    # Step 2:
    # Create the employee_profiles table.

    op.create_table(
        "employee_profiles",

        sa.Column(
            "id",
            sa.UUID(),
            nullable=False,
        ),

        sa.Column(
            "organization_id",
            sa.UUID(),
            nullable=False,
        ),

        sa.Column(
            "user_id",
            sa.UUID(),
            nullable=False,
        ),

        sa.Column(
            "employee_code",
            sa.String(length=50),
            nullable=False,
        ),

        sa.Column(
            "department",
            sa.String(length=100),
            nullable=True,
        ),

        sa.Column(
            "designation",
            sa.String(length=100),
            nullable=True,
        ),

        sa.Column(
            "phone",
            sa.String(length=30),
            nullable=True,
        ),

        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),

        # Organization foreign key.

        sa.ForeignKeyConstraint(
            ["organization_id"],
            ["organizations.id"],
            ondelete="CASCADE",
        ),

        # Ensures the employee profile and user
        # belong to the same organization.

        sa.ForeignKeyConstraint(
            ["user_id", "organization_id"],
            ["users.id", "users.organization_id"],
            name="fk_employee_user_organization",
            ondelete="CASCADE",
        ),

        # Primary key.

        sa.PrimaryKeyConstraint("id"),

        # Employee code must be unique within
        # each organization.

        sa.UniqueConstraint(
            "organization_id",
            "employee_code",
            name="uq_employee_code_per_organization",
        ),

        # One employee profile per user.

        sa.UniqueConstraint("user_id"),
    )

    # Step 3:
    # Create an index for organization-based queries.

    op.create_index(
        op.f("ix_employee_profiles_organization_id"),
        "employee_profiles",
        ["organization_id"],
        unique=False,
    )


# ---------------------------------------------------------
# Downgrade
# ---------------------------------------------------------

def downgrade() -> None:
    """Downgrade schema."""

    # Step 1:
    # Remove the employee organization index.

    op.drop_index(
        op.f("ix_employee_profiles_organization_id"),
        table_name="employee_profiles",
    )

    # Step 2:
    # Remove the employee table before removing
    # the unique constraint it depends on.

    op.drop_table("employee_profiles")

    # Step 3:
    # Remove the composite unique constraint from users.

    op.drop_constraint(
        "uq_user_id_organization_id",
        "users",
        type_="unique",
    )
