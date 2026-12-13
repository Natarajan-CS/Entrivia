
from uuid import UUID
from typing import Literal
from datetime import datetime

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    ConfigDict,
    field_validator,
)


# ---------------------------------------------------------
# Organization Registration
# ---------------------------------------------------------

class OrganizationRegister(BaseModel):
    organization_type: Literal["office", "apartment"]

    organization_name: str = Field(
        min_length=2,
        max_length=150,
    )

    organization_email: EmailStr

    address: str | None = None

    phone: str | None = Field(
        default=None,
        max_length=30,
    )

    admin_name: str = Field(
        min_length=2,
        max_length=150,
    )

    admin_email: EmailStr

    admin_password: str = Field(
        min_length=12,
        max_length=128,
    )


class OrganizationRegisterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    organization_id: UUID
    organization_name: str
    organization_type: str
    status: str
    message: str


# ---------------------------------------------------------
# Super Admin Authentication
# ---------------------------------------------------------

class SuperAdminLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class SuperAdminProfile(BaseModel):
    id: UUID
    full_name: str
    email: EmailStr
    role: str


# ---------------------------------------------------------
# Organization Approval
# ---------------------------------------------------------

class PendingOrganizationResponse(BaseModel):
    organization_id: UUID
    organization_name: str
    organization_type: str
    organization_email: EmailStr
    status: str
    created_at: datetime
    primary_admin_name: str
    primary_admin_email: EmailStr


class OrganizationDecisionRequest(BaseModel):
    remarks: str | None = Field(
        default=None,
        max_length=500,
    )


class OrganizationDecisionResponse(BaseModel):
    organization_id: UUID
    organization_name: str
    status: str
    message: str


# ---------------------------------------------------------
# Organization Admin Authentication
# ---------------------------------------------------------

class OrganizationAdminLogin(BaseModel):
    email: EmailStr
    password: str


class OrganizationAdminProfile(BaseModel):
    id: UUID
    full_name: str
    email: EmailStr
    role: Literal["org_admin"]
    organization_id: UUID
    organization_name: str
    organization_type: Literal["office", "apartment"]
    organization_status: str
    is_primary_admin: bool


# ---------------------------------------------------------
# Organization Management
# ---------------------------------------------------------

class OrganizationListResponse(BaseModel):
    organization_id: UUID
    organization_name: str
    organization_type: Literal["office", "apartment"]
    organization_email: EmailStr

    status: Literal[
        "pending",
        "active",
        "rejected",
        "suspended",
    ]

    created_at: datetime
    primary_admin_name: str | None = None
    primary_admin_email: EmailStr | None = None


class OrganizationStatusChangeResponse(BaseModel):
    organization_id: UUID
    organization_name: str
    status: Literal["active", "suspended"]
    message: str


# ---------------------------------------------------------
# Employee Registration
# ---------------------------------------------------------

class EmployeeCreate(BaseModel):
    full_name: str = Field(
        min_length=2,
        max_length=150,
    )

    email: EmailStr

    password: str = Field(
        min_length=12,
        max_length=128,
    )

    employee_code: str = Field(
        min_length=1,
        max_length=50,
    )

    department: str | None = Field(
        default=None,
        max_length=100,
    )

    designation: str | None = Field(
        default=None,
        max_length=100,
    )

    phone: str | None = Field(
        default=None,
        max_length=30,
    )


class EmployeeCreateResponse(BaseModel):
    user_id: UUID
    employee_profile_id: UUID
    organization_id: UUID

    full_name: str
    email: EmailStr
    role: Literal["employee"]

    employee_code: str
    department: str | None
    designation: str | None
    phone: str | None

    is_active: bool
    created_at: datetime

    message: str


# ---------------------------------------------------------
# Employee Listing Response
# ---------------------------------------------------------

class EmployeeListResponse(BaseModel):
    user_id: UUID
    employee_profile_id: UUID
    organization_id: UUID

    full_name: str
    email: EmailStr
    role: Literal["employee"]

    employee_code: str
    department: str | None
    designation: str | None
    phone: str | None

    is_active: bool
    created_at: datetime


# ---------------------------------------------------------
# Employee Update Request
# ---------------------------------------------------------

class EmployeeUpdate(BaseModel):
    full_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )

    employee_code: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
    )

    department: str | None = Field(
        default=None,
        max_length=100,
    )

    designation: str | None = Field(
        default=None,
        max_length=100,
    )

    phone: str | None = Field(
        default=None,
        max_length=30,
    )


# ---------------------------------------------------------
# Employee Authentication Schemas
# ---------------------------------------------------------

class EmployeeLogin(BaseModel):
    email: EmailStr
    password: str


class EmployeeProfileResponse(BaseModel):
    user_id: UUID
    employee_profile_id: UUID
    organization_id: UUID

    full_name: str
    email: EmailStr
    role: str

    employee_code: str
    department: str | None = None
    designation: str | None = None
    phone: str | None = None

    organization_name: str
    organization_type: str
    is_active: bool


# =========================================================
# FLAT MANAGEMENT SCHEMAS (NEW)
# =========================================================


# ---------------------------------------------------------
# Flat Registration Request
# ---------------------------------------------------------

class FlatCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    flat_number: str = Field(
        min_length=1,
        max_length=50,
    )

    block: str = Field(
        default="",
        max_length=50,
    )

    floor: int | None = None

    @field_validator(
        "flat_number",
        mode="before",
    )
    @classmethod
    def normalize_flat_number(cls, value):
        if isinstance(value, str):
            return value.strip().upper()

        return value

    @field_validator(
        "block",
        mode="before",
    )
    @classmethod
    def normalize_block(cls, value):
        if value is None:
            return ""

        if isinstance(value, str):
            return value.strip().upper()

        return value


# ---------------------------------------------------------
# Flat Update Request
# ---------------------------------------------------------

class FlatUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    flat_number: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
    )

    block: str | None = Field(
        default=None,
        max_length=50,
    )

    floor: int | None = None

    @field_validator(
        "flat_number",
        mode="before",
    )
    @classmethod
    def normalize_flat_number(cls, value):
        if value is None:
            raise ValueError(
                "Flat number cannot be null"
            )

        if isinstance(value, str):
            return value.strip().upper()

        return value

    @field_validator(
        "block",
        mode="before",
    )
    @classmethod
    def normalize_block(cls, value):
        if value is None:
            return ""

        if isinstance(value, str):
            return value.strip().upper()

        return value


# ---------------------------------------------------------
# Flat Response
# ---------------------------------------------------------

class FlatResponse(BaseModel):
    flat_id: UUID
    organization_id: UUID

    flat_number: str
    block: str
    floor: int | None

    is_active: bool
    created_at: datetime


# ---------------------------------------------------------
# Flat Listing Response
# ---------------------------------------------------------

class FlatListResponse(FlatResponse):
    total_residents: int = Field(ge=0)

    active_residents: int = Field(ge=0)

    primary_resident_id: UUID | None = None
    primary_resident_name: str | None = None


# =========================================================
# RESIDENT MANAGEMENT SCHEMAS (NEW)
# =========================================================


# ---------------------------------------------------------
# Resident Registration Request
# ---------------------------------------------------------

class ResidentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(
        min_length=2,
        max_length=150,
    )

    email: EmailStr

    password: str = Field(
        min_length=12,
        max_length=128,
    )

    resident_code: str = Field(
        min_length=1,
        max_length=50,
    )

    flat_id: UUID

    phone: str | None = Field(
        default=None,
        max_length=30,
    )

    is_primary: bool = False

    @field_validator(
        "full_name",
        mode="before",
    )
    @classmethod
    def normalize_full_name(cls, value):
        if isinstance(value, str):
            return value.strip()

        return value

    @field_validator(
        "resident_code",
        mode="before",
    )
    @classmethod
    def normalize_resident_code(cls, value):
        if isinstance(value, str):
            return value.strip().upper()

        return value

    @field_validator(
        "phone",
        mode="before",
    )
    @classmethod
    def normalize_phone(cls, value):
        if isinstance(value, str):
            return value.strip() or None

        return value


# ---------------------------------------------------------
# Resident Update Request
# ---------------------------------------------------------

class ResidentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )

    resident_code: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
    )

    phone: str | None = Field(
        default=None,
        max_length=30,
    )

    @field_validator(
        "full_name",
        mode="before",
    )
    @classmethod
    def normalize_full_name(cls, value):
        if value is None:
            raise ValueError(
                "Full name cannot be null"
            )

        if isinstance(value, str):
            return value.strip()

        return value

    @field_validator(
        "resident_code",
        mode="before",
    )
    @classmethod
    def normalize_resident_code(cls, value):
        if value is None:
            raise ValueError(
                "Resident code cannot be null"
            )

        if isinstance(value, str):
            return value.strip().upper()

        return value

    @field_validator(
        "phone",
        mode="before",
    )
    @classmethod
    def normalize_phone(cls, value):
        if isinstance(value, str):
            return value.strip() or None

        return value


# ---------------------------------------------------------
# Resident Listing Response
# ---------------------------------------------------------

class ResidentListResponse(BaseModel):
    user_id: UUID
    resident_profile_id: UUID
    organization_id: UUID

    full_name: str
    email: EmailStr
    role: Literal["resident"]

    resident_code: str
    phone: str | None

    flat_id: UUID
    flat_number: str
    block: str
    floor: int | None

    is_primary: bool
    is_active: bool

    created_at: datetime


# ---------------------------------------------------------
# Resident Registration Response
# ---------------------------------------------------------

class ResidentCreateResponse(ResidentListResponse):
    message: str


# ---------------------------------------------------------
# Primary Resident Transfer Request
# ---------------------------------------------------------

class ResidentPrimaryTransfer(BaseModel):
    model_config = ConfigDict(extra="forbid")

    new_primary_resident_id: UUID


# ---------------------------------------------------------
# Resident Authentication Schemas
# ---------------------------------------------------------

class ResidentLogin(BaseModel):
    email: EmailStr
    password: str


class ResidentProfileResponse(BaseModel):
    user_id: UUID
    resident_profile_id: UUID
    organization_id: UUID
    flat_id: UUID

    full_name: str
    email: EmailStr
    role: str

    resident_code: str
    phone: str | None = None
    is_primary: bool

    flat_number: str
    block: str
    floor: int | None = None
    flat_is_active: bool

    organization_name: str
    organization_type: str
    is_active: bool


# =========================================================
# SECURITY GUARD MANAGEMENT SCHEMAS
# =========================================================

class SecurityGuardCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(
        min_length=2,
        max_length=150,
    )

    email: EmailStr

    password: str = Field(
        min_length=12,
        max_length=128,
    )

    guard_code: str = Field(
        min_length=1,
        max_length=50,
    )

    phone: str | None = Field(
        default=None,
        max_length=30,
    )

    assigned_gate: str | None = Field(
        default=None,
        max_length=100,
    )

    shift: str | None = Field(
        default=None,
        max_length=50,
    )

    @field_validator("full_name", mode="before")
    @classmethod
    def normalize_full_name(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("guard_code", mode="before")
    @classmethod
    def normalize_guard_code(cls, value):
        if isinstance(value, str):
            return value.strip().upper()
        return value

    @field_validator("phone", "assigned_gate", "shift", mode="before")
    @classmethod
    def normalize_optional_fields(cls, value):
        if isinstance(value, str):
            return value.strip() or None
        return value


class SecurityGuardUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )

    guard_code: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
    )

    phone: str | None = Field(
        default=None,
        max_length=30,
    )

    assigned_gate: str | None = Field(
        default=None,
        max_length=100,
    )

    shift: str | None = Field(
        default=None,
        max_length=50,
    )

    @field_validator("full_name", mode="before")
    @classmethod
    def normalize_full_name(cls, value):
        if value is None:
            raise ValueError("Full name cannot be null")
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("guard_code", mode="before")
    @classmethod
    def normalize_guard_code(cls, value):
        if value is None:
            raise ValueError("Guard code cannot be null")
        if isinstance(value, str):
            return value.strip().upper()
        return value

    @field_validator("phone", "assigned_gate", "shift", mode="before")
    @classmethod
    def normalize_optional_fields(cls, value):
        if isinstance(value, str):
            return value.strip() or None
        return value


class SecurityGuardListResponse(BaseModel):
    user_id: UUID
    guard_profile_id: UUID
    organization_id: UUID

    full_name: str
    email: EmailStr
    role: Literal["security_guard"]

    guard_code: str
    phone: str | None
    assigned_gate: str | None
    shift: str | None

    is_active: bool
    created_at: datetime


class SecurityGuardCreateResponse(SecurityGuardListResponse):
    message: str


# ---------------------------------------------------------
# Security Guard Authentication Schemas
# ---------------------------------------------------------

class SecurityGuardLogin(BaseModel):
    email: EmailStr
    password: str


class SecurityGuardProfileResponse(BaseModel):
    user_id: UUID
    guard_profile_id: UUID
    organization_id: UUID

    full_name: str
    email: EmailStr
    role: str

    guard_code: str
    phone: str | None = None
    assigned_gate: str | None = None
    shift: str | None = None

    organization_name: str
    organization_type: str
    is_active: bool


# =========================================================
# DIGITAL ACCESS PASS SCHEMAS
# =========================================================

class AccessPassGenerateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    expires_in_hours: int = Field(
        default=24,
        ge=1,
        le=720,
    )


class AccessPassRevokeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reason: str | None = Field(
        default=None,
        max_length=255,
    )

    @field_validator("reason", mode="before")
    @classmethod
    def normalize_reason(cls, value):
        if isinstance(value, str):
            return value.strip() or None
        return value


class AccessPassResponse(BaseModel):
    pass_id: UUID
    organization_id: UUID
    user_id: UUID

    pass_code: str
    pass_type: Literal["employee", "resident"]
    status: Literal["active", "revoked", "expired"]

    holder_name: str
    holder_code: str
    department_or_flat: str | None = None
    organization_name: str

    issued_at: datetime
    expires_at: datetime
    revoked_at: datetime | None = None
    revocation_reason: str | None = None


class AccessPassVerifyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass_code: str = Field(
        min_length=4,
        max_length=64,
    )

    @field_validator("pass_code", mode="before")
    @classmethod
    def normalize_pass_code(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class AccessPassVerifyResponse(BaseModel):
    valid: bool
    status: Literal["active", "revoked", "expired", "invalid"]
    message: str

    pass_code: str
    pass_type: Literal["employee", "resident"] | None = None
    holder_name: str | None = None
    holder_code: str | None = None
    department_or_flat: str | None = None
    organization_name: str | None = None
    expires_at: datetime | None = None
    verified_at: datetime


# =========================================================
# VISITOR MANAGEMENT SCHEMAS
# =========================================================

class VisitorHostResponse(BaseModel):
    user_id: UUID
    full_name: str
    role: Literal["employee", "resident"]
    code: str
    detail: str | None = None
    flat_id: UUID | None = None


class VisitorPreRegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    visitor_name: str = Field(min_length=2, max_length=150)
    visitor_phone: str = Field(min_length=5, max_length=30)
    visitor_email: EmailStr | None = None
    purpose: str = Field(min_length=2, max_length=255)
    expected_at: datetime | None = None
    valid_hours: int = Field(default=24, ge=1, le=720)

    @field_validator("visitor_name", "visitor_phone", "purpose", mode="before")
    @classmethod
    def strip_required(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class VisitorWalkInRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    visitor_name: str = Field(min_length=2, max_length=150)
    visitor_phone: str = Field(min_length=5, max_length=30)
    visitor_email: EmailStr | None = None
    purpose: str = Field(min_length=2, max_length=255)
    host_user_id: UUID
    valid_hours: int = Field(default=12, ge=1, le=720)

    @field_validator("visitor_name", "visitor_phone", "purpose", mode="before")
    @classmethod
    def strip_required(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class VisitorApproveRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    valid_hours: int = Field(default=12, ge=1, le=720)


class VisitorRejectRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reason: str | None = Field(default=None, max_length=255)

    @field_validator("reason", mode="before")
    @classmethod
    def normalize_reason(cls, value):
        if isinstance(value, str):
            return value.strip() or None
        return value


class VisitorResponse(BaseModel):
    visitor_id: UUID
    organization_id: UUID
    host_user_id: UUID
    flat_id: UUID | None = None

    host_name: str
    host_code: str
    host_detail: str | None = None

    visitor_name: str
    visitor_phone: str
    visitor_email: EmailStr | None = None
    purpose: str

    visit_type: Literal["pre_registered", "walk_in"]
    status: Literal[
        "pending",
        "approved",
        "rejected",
        "checked_in",
        "checked_out",
        "cancelled",
        "expired",
    ]

    visitor_pass_code: str | None = None
    expected_at: datetime | None = None
    valid_until: datetime | None = None
    approved_at: datetime | None = None
    rejected_at: datetime | None = None
    rejection_reason: str | None = None
    checked_in_at: datetime | None = None
    checked_out_at: datetime | None = None
    created_at: datetime


class VisitorVerifyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    visitor_pass_code: str = Field(min_length=4, max_length=64)

    @field_validator("visitor_pass_code", mode="before")
    @classmethod
    def normalize_code(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class VisitorVerifyResponse(BaseModel):
    valid: bool
    status: str
    message: str

    visitor_id: UUID | None = None
    visitor_pass_code: str
    visitor_name: str | None = None
    visitor_phone: str | None = None
    purpose: str | None = None
    visit_type: str | None = None

    host_name: str | None = None
    host_detail: str | None = None
    organization_name: str | None = None
    valid_until: datetime | None = None
    verified_at: datetime


# =========================================================
# ENTRY / EXIT MANAGEMENT SCHEMAS
# =========================================================

class EntryExitScanRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass_code: str = Field(min_length=4, max_length=64)
    verification_method: Literal["qr_scan", "manual"] = "qr_scan"
    gate_name: str | None = Field(default=None, max_length=100)
    notes: str | None = Field(default=None, max_length=255)

    @field_validator("pass_code", "gate_name", "notes", mode="before")
    @classmethod
    def strip_strings(cls, value):
        if isinstance(value, str):
            return value.strip() or None
        return value


class EntryExitManualRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    subject_type: Literal["employee", "resident", "visitor"]
    subject_id: UUID
    gate_name: str | None = Field(default=None, max_length=100)
    notes: str | None = Field(default=None, max_length=255)

    @field_validator("gate_name", "notes", mode="before")
    @classmethod
    def strip_strings(cls, value):
        if isinstance(value, str):
            return value.strip() or None
        return value


class EntryExitLogResponse(BaseModel):
    log_id: UUID
    organization_id: UUID

    subject_type: Literal["employee", "resident", "visitor"]
    user_id: UUID | None = None
    visitor_id: UUID | None = None

    subject_name: str
    subject_code: str | None = None
    subject_detail: str | None = None

    recorded_by_guard_name: str | None = None
    pass_code_used: str | None = None
    verification_method: Literal["qr_scan", "manual"]
    gate_name: str | None = None

    entry_time: datetime
    exit_time: datetime | None = None
    status: Literal["checked_in", "checked_out"]
    notes: str | None = None


class EntryExitScanResponse(BaseModel):
    action: Literal["checked_in", "checked_out"]
    message: str
    log: EntryExitLogResponse


# =========================================================
# NOTIFICATION SCHEMAS
# =========================================================

class NotificationResponse(BaseModel):
    notification_id: UUID
    organization_id: UUID
    recipient_user_id: UUID

    category: str
    title: str
    message: str
    is_read: bool
    read_at: datetime | None = None
    created_at: datetime


class NotificationUnreadCountResponse(BaseModel):
    unread_count: int


class NotificationBroadcastRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    target_group: Literal[
        "all_members",
        "employees",
        "residents",
        "security_guards",
    ] = "all_members"
    title: str = Field(min_length=2, max_length=150)
    message: str = Field(min_length=2, max_length=500)

    @field_validator("title", "message", mode="before")
    @classmethod
    def strip_text(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class NotificationBroadcastResponse(BaseModel):
    sent_count: int
    message: str
