
import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)

from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


# ---------------------------------------------------------
# 1. Organization Model
# ---------------------------------------------------------

class Organization(Base):
    __tablename__ = "organizations"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    email: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    organization_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        server_default=text("'pending'"),
    )

    address: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    phone: Mapped[str | None] = mapped_column(
        String(30),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Organization relationships

    users: Mapped[list["User"]] = relationship(
        back_populates="organization",
    )

    admins: Mapped[list["OrganizationAdmin"]] = relationship(
        back_populates="organization",
    )

    approvals: Mapped[list["OrganizationApproval"]] = relationship(
        back_populates="organization",
    )

    employee_profiles: Mapped[list["EmployeeProfile"]] = relationship(
        back_populates="organization",
        overlaps="employee_profile,user",
    )

    __table_args__ = (
        CheckConstraint(
            "organization_type IN ('office', 'apartment')",
            name="ck_organization_type",
        ),

        CheckConstraint(
            "status IN ('pending', 'active', 'rejected', 'suspended')",
            name="ck_organization_status",
        ),

        Index(
            "ix_organizations_status",
            "status",
        ),
    )


# ---------------------------------------------------------
# 2. User Model
# ---------------------------------------------------------

class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    organization_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "organizations.id",
            ondelete="CASCADE",
        ),
        nullable=True,
        index=True,
    )

    full_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    email: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        unique=True,
        index=True,
    )

    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    role: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=text("true"),
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # User relationships

    organization: Mapped["Organization | None"] = relationship(
        back_populates="users",
    )

    admin_profile: Mapped["OrganizationAdmin | None"] = relationship(
        back_populates="user",
        uselist=False,
    )

    employee_profile: Mapped["EmployeeProfile | None"] = relationship(
        back_populates="user",
        uselist=False,
        foreign_keys=(
            "[EmployeeProfile.user_id, "
            "EmployeeProfile.organization_id]"
        ),
        overlaps="employee_profiles,organization",
    )

    approval_decisions: Mapped[list["OrganizationApproval"]] = relationship(
        back_populates="reviewed_by_user",
    )

    __table_args__ = (
        CheckConstraint(
            "role IN ("
            "'super_admin', 'org_admin', "
            "'employee', 'resident', 'security_guard'"
            ")",
            name="ck_user_role",
        ),

        CheckConstraint(
            "(role = 'super_admin' AND organization_id IS NULL) "
            "OR (role <> 'super_admin' AND organization_id IS NOT NULL)",
            name="ck_user_organization_role",
        ),

        # Required for composite foreign keys.

        UniqueConstraint(
            "id",
            "organization_id",
            name="uq_user_id_organization_id",
        ),
    )


# ---------------------------------------------------------
# 3. Organization Admin Model
# ---------------------------------------------------------

class OrganizationAdmin(Base):
    __tablename__ = "organization_admins"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "organizations.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "users.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        unique=True,
    )

    is_primary: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=text("false"),
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # Organization Admin relationships

    organization: Mapped["Organization"] = relationship(
        back_populates="admins",
    )

    user: Mapped["User"] = relationship(
        back_populates="admin_profile",
    )

    __table_args__ = (
        Index(
            "uq_primary_admin_per_organization",
            "organization_id",
            unique=True,
            postgresql_where=text("is_primary = true"),
        ),
    )


# ---------------------------------------------------------
# 4. Organization Approval Model
# ---------------------------------------------------------

class OrganizationApproval(Base):
    __tablename__ = "organization_approvals"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "organizations.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    reviewed_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "users.id",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )

    decision: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    remarks: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    reviewed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # Organization Approval relationships

    organization: Mapped["Organization"] = relationship(
        back_populates="approvals",
    )

    reviewed_by_user: Mapped["User"] = relationship(
        back_populates="approval_decisions",
    )

    __table_args__ = (
        CheckConstraint(
            "decision IN ('approved', 'rejected')",
            name="ck_approval_decision",
        ),
    )


# ---------------------------------------------------------
# 5. Employee Profile Model
# ---------------------------------------------------------

class EmployeeProfile(Base):
    __tablename__ = "employee_profiles"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "organizations.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        unique=True,
    )

    employee_code: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    department: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    designation: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    phone: Mapped[str | None] = mapped_column(
        String(30),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # Employee Profile relationships

    organization: Mapped["Organization"] = relationship(
        back_populates="employee_profiles",
        overlaps="employee_profile,user",
    )

    user: Mapped["User"] = relationship(
        back_populates="employee_profile",
        foreign_keys=[user_id, organization_id],
        overlaps="employee_profiles,organization",
    )

    __table_args__ = (

        # Ensures the employee and user belong
        # to the same organization.

        ForeignKeyConstraint(
            ["user_id", "organization_id"],
            ["users.id", "users.organization_id"],
            name="fk_employee_user_organization",
            ondelete="CASCADE",
        ),

        # Employee code must be unique within
        # each organization.

        UniqueConstraint(
            "organization_id",
            "employee_code",
            name="uq_employee_code_per_organization",
        ),
    )


# ---------------------------------------------------------
# 6. Flat Model (NEW)
# ---------------------------------------------------------

class Flat(Base):
    __tablename__ = "flats"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "organizations.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    flat_number: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    block: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        server_default=text("''"),
    )

    floor: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=text("true"),
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # Flat relationships

    organization: Mapped["Organization"] = relationship()

    residents: Mapped[list["ResidentProfile"]] = relationship(
        back_populates="flat",
        viewonly=True,
    )

    __table_args__ = (

        # Required for the resident profile
        # composite foreign key.

        UniqueConstraint(
            "id",
            "organization_id",
            name="uq_flat_id_organization_id",
        ),

        # Prevent duplicate flats within the
        # same block and organization.

        UniqueConstraint(
            "organization_id",
            "block",
            "flat_number",
            name="uq_flat_number_per_block_organization",
        ),

        # Prevent empty flat numbers.

        CheckConstraint(
            "length(trim(flat_number)) > 0",
            name="ck_flat_number_not_blank",
        ),
    )


# ---------------------------------------------------------
# 7. Resident Profile Model (NEW)
# ---------------------------------------------------------

class ResidentProfile(Base):
    __tablename__ = "resident_profiles"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "organizations.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        unique=True,
    )

    flat_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
    )

    resident_code: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    phone: Mapped[str | None] = mapped_column(
        String(30),
        nullable=True,
    )

    is_primary: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=text("false"),
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # Resident Profile relationships
    # Assign foreign key IDs explicitly in CRUD operations.

    organization: Mapped["Organization"] = relationship(
        viewonly=True,
    )

    user: Mapped["User"] = relationship(
        viewonly=True,
    )

    flat: Mapped["Flat"] = relationship(
        back_populates="residents",
        viewonly=True,
    )

    __table_args__ = (

        # Ensures the resident and user belong
        # to the same organization.

        ForeignKeyConstraint(
            ["user_id", "organization_id"],
            ["users.id", "users.organization_id"],
            name="fk_resident_user_organization",
            ondelete="CASCADE",
        ),

        # Ensures the resident and assigned flat
        # belong to the same organization.

        ForeignKeyConstraint(
            ["flat_id", "organization_id"],
            ["flats.id", "flats.organization_id"],
            name="fk_resident_flat_organization",
            ondelete="CASCADE",
        ),

        # Resident code must be unique within
        # each organization.

        UniqueConstraint(
            "organization_id",
            "resident_code",
            name="uq_resident_code_per_organization",
        ),

        # Allow at most one primary resident per flat.

        Index(
            "uq_primary_resident_per_flat",
            "flat_id",
            unique=True,
            postgresql_where=text("is_primary = true"),
        ),
    )


# ---------------------------------------------------------
# 8. Security Guard Profile Model
# ---------------------------------------------------------

class SecurityGuardProfile(Base):
    __tablename__ = "security_guard_profiles"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "organizations.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        unique=True,
    )

    guard_code: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    phone: Mapped[str | None] = mapped_column(
        String(30),
        nullable=True,
    )

    assigned_gate: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    shift: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # Security Guard Profile relationships
    # Assign foreign key IDs explicitly in CRUD operations.

    organization: Mapped["Organization"] = relationship(
        viewonly=True,
    )

    user: Mapped["User"] = relationship(
        viewonly=True,
    )

    __table_args__ = (

        # Ensures the security guard and user belong
        # to the same organization.

        ForeignKeyConstraint(
            ["user_id", "organization_id"],
            ["users.id", "users.organization_id"],
            name="fk_security_guard_user_organization",
            ondelete="CASCADE",
        ),

        # Guard code must be unique within
        # each organization.

        UniqueConstraint(
            "organization_id",
            "guard_code",
            name="uq_guard_code_per_organization",
        ),
    )


# ---------------------------------------------------------
# 9. Digital Access Pass Model
# ---------------------------------------------------------

class AccessPass(Base):
    __tablename__ = "access_passes"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "organizations.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
    )

    pass_code: Mapped[str] = mapped_column(
        String(64),
        nullable=False,
        unique=True,
        index=True,
    )

    pass_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        server_default=text("'active'"),
    )

    issued_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    revoked_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    revoked_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "users.id",
            ondelete="SET NULL",
        ),
        nullable=True,
    )

    revocation_reason: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    organization: Mapped["Organization"] = relationship(
        viewonly=True,
    )

    user: Mapped["User"] = relationship(
        foreign_keys=[user_id, organization_id],
        viewonly=True,
    )

    __table_args__ = (
        ForeignKeyConstraint(
            ["user_id", "organization_id"],
            ["users.id", "users.organization_id"],
            name="fk_access_pass_user_organization",
            ondelete="CASCADE",
        ),
        CheckConstraint(
            "pass_type IN ('employee', 'resident')",
            name="ck_access_pass_type",
        ),
        CheckConstraint(
            "status IN ('active', 'revoked', 'expired')",
            name="ck_access_pass_status",
        ),
        Index(
            "ix_access_passes_org_user_status",
            "organization_id",
            "user_id",
            "status",
        ),
    )


# ---------------------------------------------------------
# 10. Visitor Management Model
# ---------------------------------------------------------

class Visitor(Base):
    __tablename__ = "visitors"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "organizations.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    host_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
    )

    flat_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        nullable=True,
        index=True,
    )

    registered_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "users.id",
            ondelete="SET NULL",
        ),
        nullable=True,
    )

    approved_by_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "users.id",
            ondelete="SET NULL",
        ),
        nullable=True,
    )

    visitor_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    visitor_phone: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    visitor_email: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    purpose: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    visit_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        server_default=text("'pending'"),
    )

    visitor_pass_code: Mapped[str | None] = mapped_column(
        String(64),
        nullable=True,
        unique=True,
        index=True,
    )

    expected_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    valid_until: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    approved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    rejected_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    rejection_reason: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    checked_in_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    checked_out_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    organization: Mapped["Organization"] = relationship(
        viewonly=True,
    )

    host_user: Mapped["User"] = relationship(
        foreign_keys=[host_user_id, organization_id],
        viewonly=True,
    )

    flat: Mapped["Flat | None"] = relationship(
        foreign_keys=[flat_id, organization_id],
        viewonly=True,
    )

    __table_args__ = (
        ForeignKeyConstraint(
            ["host_user_id", "organization_id"],
            ["users.id", "users.organization_id"],
            name="fk_visitor_host_user_organization",
            ondelete="CASCADE",
        ),
        ForeignKeyConstraint(
            ["flat_id", "organization_id"],
            ["flats.id", "flats.organization_id"],
            name="fk_visitor_flat_organization",
            ondelete="SET NULL",
        ),
        CheckConstraint(
            "visit_type IN ('pre_registered', 'walk_in')",
            name="ck_visitor_visit_type",
        ),
        CheckConstraint(
            "status IN ("
            "'pending', 'approved', 'rejected', "
            "'checked_in', 'checked_out', 'cancelled', 'expired'"
            ")",
            name="ck_visitor_status",
        ),
        Index(
            "ix_visitors_org_status",
            "organization_id",
            "status",
        ),
    )


# ---------------------------------------------------------
# 11. Entry / Exit Log Model
# ---------------------------------------------------------

class EntryExitLog(Base):
    __tablename__ = "entry_exit_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "organizations.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    subject_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        nullable=True,
        index=True,
    )

    visitor_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "visitors.id",
            ondelete="SET NULL",
        ),
        nullable=True,
        index=True,
    )

    recorded_by_guard_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "users.id",
            ondelete="SET NULL",
        ),
        nullable=True,
    )

    pass_code_used: Mapped[str | None] = mapped_column(
        String(64),
        nullable=True,
    )

    verification_method: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        server_default=text("'qr_scan'"),
    )

    gate_name: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    entry_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    exit_time: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        server_default=text("'checked_in'"),
    )

    notes: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    organization: Mapped["Organization"] = relationship(
        viewonly=True,
    )

    __table_args__ = (
        ForeignKeyConstraint(
            ["user_id", "organization_id"],
            ["users.id", "users.organization_id"],
            name="fk_entry_exit_user_organization",
            ondelete="SET NULL",
        ),
        CheckConstraint(
            "subject_type IN ('employee', 'resident', 'visitor')",
            name="ck_entry_exit_subject_type",
        ),
        CheckConstraint(
            "verification_method IN ('qr_scan', 'manual')",
            name="ck_entry_exit_verification_method",
        ),
        CheckConstraint(
            "status IN ('checked_in', 'checked_out')",
            name="ck_entry_exit_status",
        ),
        Index(
            "ix_entry_exit_org_status",
            "organization_id",
            "status",
        ),
    )


# ---------------------------------------------------------
# 12. In-App Notification Model
# ---------------------------------------------------------

class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "organizations.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    recipient_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        nullable=False,
        index=True,
    )

    category: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
    )

    title: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    message: Mapped[str] = mapped_column(
        String(500),
        nullable=False,
    )

    is_read: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=text("false"),
    )

    read_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    organization: Mapped["Organization"] = relationship(
        viewonly=True,
    )

    __table_args__ = (
        ForeignKeyConstraint(
            ["recipient_user_id", "organization_id"],
            ["users.id", "users.organization_id"],
            name="fk_notification_recipient_organization",
            ondelete="CASCADE",
        ),
        Index(
            "ix_notifications_org_recipient_read",
            "organization_id",
            "recipient_user_id",
            "is_read",
        ),
    )
