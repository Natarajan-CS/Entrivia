
from datetime import datetime, timedelta, timezone
import secrets
from uuid import UUID

from sqlalchemy import select, func
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from models import (
    Organization,
    OrganizationAdmin,
    User,
    EmployeeProfile,
    Flat,
    ResidentProfile,
    SecurityGuardProfile,
    AccessPass,
    Visitor,
    EntryExitLog,
    Notification,
)

from schemas import (
    OrganizationRegister,
    EmployeeCreate,
    FlatCreate,
    FlatUpdate,
    ResidentCreate,
    ResidentUpdate,
    SecurityGuardCreate,
    SecurityGuardUpdate,
    VisitorPreRegisterRequest,
    VisitorWalkInRequest,
    EntryExitScanRequest,
    EntryExitManualRequest,
)

from security import hash_password


# =========================================================
# ORGANIZATION REGISTRATION
# =========================================================

class EmailAlreadyRegisteredError(Exception):
    pass


def register_organization(
    db: Session,
    data: OrganizationRegister,
):
    admin_email = str(data.admin_email).strip().lower()
    org_email = str(data.organization_email).strip().lower()

    existing_user = db.scalar(
        select(User).where(User.email == admin_email)
    )

    if existing_user:
        raise EmailAlreadyRegisteredError(
            "Admin email is already registered"
        )

    hashed_password = hash_password(data.admin_password)

    try:
        organization = Organization(
            name=data.organization_name.strip(),
            email=org_email,
            organization_type=data.organization_type,
            address=data.address,
            phone=data.phone,
            status="pending",
        )

        db.add(organization)
        db.flush()

        primary_admin = User(
            organization_id=organization.id,
            full_name=data.admin_name.strip(),
            email=admin_email,
            password_hash=hashed_password,
            role="org_admin",
            is_active=False,
        )

        db.add(primary_admin)
        db.flush()

        admin_profile = OrganizationAdmin(
            organization_id=organization.id,
            user_id=primary_admin.id,
            is_primary=True,
        )

        db.add(admin_profile)

        db.commit()
        db.refresh(organization)

        return organization

    except Exception:
        db.rollback()
        raise


# =========================================================
# EMPLOYEE REGISTRATION
# =========================================================

class EmployeeAlreadyExistsError(Exception):
    pass


class EmployeeCodeAlreadyExistsError(Exception):
    pass


def create_employee(
    db: Session,
    organization_id,
    data: EmployeeCreate,
):
    email = str(data.email).strip().lower()
    employee_code = data.employee_code.strip()
    full_name = data.full_name.strip()

    if not full_name or not employee_code:
        raise ValueError(
            "Full name and employee code cannot be blank."
        )

    existing_user = db.scalar(
        select(User).where(User.email == email)
    )

    if existing_user is not None:
        raise EmployeeAlreadyExistsError(
            "Employee email is already registered."
        )

    existing_code = db.scalar(
        select(EmployeeProfile).where(
            EmployeeProfile.organization_id == organization_id,
            EmployeeProfile.employee_code == employee_code,
        )
    )

    if existing_code is not None:
        raise EmployeeCodeAlreadyExistsError(
            "Employee code already exists in this organization."
        )

    hashed_password = hash_password(data.password)

    try:
        user = User(
            organization_id=organization_id,
            full_name=full_name,
            email=email,
            password_hash=hashed_password,
            role="employee",
            is_active=True,
        )

        db.add(user)
        db.flush()

        employee_profile = EmployeeProfile(
            organization_id=organization_id,
            user_id=user.id,
            employee_code=employee_code,
            department=data.department,
            designation=data.designation,
            phone=data.phone,
        )

        db.add(employee_profile)

        db.commit()

        db.refresh(user)
        db.refresh(employee_profile)

        return user, employee_profile

    except Exception:
        db.rollback()
        raise


# =========================================================
# FLAT AND RESIDENT MANAGEMENT EXCEPTIONS (NEW)
# =========================================================

class ApartmentAccessError(Exception):
    pass


class FlatAlreadyExistsError(Exception):
    pass


class FlatNotFoundError(Exception):
    pass


class FlatInactiveError(Exception):
    pass


class FlatHasActiveResidentsError(Exception):
    pass


class ResidentAlreadyExistsError(Exception):
    pass


class ResidentCodeAlreadyExistsError(Exception):
    pass


class ResidentNotFoundError(Exception):
    pass


class PrimaryResidentError(Exception):
    pass


class ResidentInactiveError(Exception):
    pass


class ResidentManagementConflictError(Exception):
    pass


# =========================================================
# COMMON HELPER FUNCTIONS
# =========================================================

def validate_apartment_organization(
    db: Session,
    organization_id: UUID,
    lock: bool = False,
):
    statement = select(Organization).where(
        Organization.id == organization_id
    )

    if lock:
        statement = statement.with_for_update()

    organization = db.scalar(statement)

    if organization is None:
        raise ApartmentAccessError(
            "Organization not found."
        )

    if organization.organization_type != "apartment":
        raise ApartmentAccessError(
            "This operation is available only for apartments."
        )

    if organization.status != "active":
        raise ApartmentAccessError(
            "Organization is not active."
        )

    return organization


def get_constraint_name(error: IntegrityError):
    original_error = error.orig
    diagnostics = getattr(original_error, "diag", None)

    return getattr(
        diagnostics,
        "constraint_name",
        None,
    )


def handle_resident_integrity_error(error: IntegrityError):
    constraint = get_constraint_name(error)

    if constraint in (
        "ix_users_email",
        "users_email_key",
    ):
        raise ResidentAlreadyExistsError(
            "Resident email is already registered."
        ) from error

    if constraint == "uq_resident_code_per_organization":
        raise ResidentCodeAlreadyExistsError(
            "Resident code already exists in this organization."
        ) from error

    if constraint == "uq_primary_resident_per_flat":
        raise PrimaryResidentError(
            "This flat already has a primary resident."
        ) from error

    raise ResidentManagementConflictError(
        "Unable to save the resident because of a database conflict."
    ) from error


# =========================================================
# FLAT MANAGEMENT
# =========================================================


# ---------------------------------------------------------
# 1. Get Individual Flat
# ---------------------------------------------------------

def get_flat_by_id(
    db: Session,
    organization_id: UUID,
    flat_id: UUID,
    lock: bool = False,
):
    statement = select(Flat).where(
        Flat.id == flat_id,
        Flat.organization_id == organization_id,
    )

    if lock:
        statement = statement.with_for_update()

    flat = db.scalar(statement)

    if flat is None:
        raise FlatNotFoundError(
            "Flat not found in this organization."
        )

    return flat


# ---------------------------------------------------------
# 2. Create Flat
# ---------------------------------------------------------

def create_flat(
    db: Session,
    organization_id: UUID,
    data: FlatCreate,
):
    try:
        validate_apartment_organization(
            db,
            organization_id,
            lock=True,
        )

        flat_number = data.flat_number.strip().upper()
        block = (data.block or "").strip().upper()

        existing_flat = db.scalar(
            select(Flat).where(
                Flat.organization_id == organization_id,
                Flat.flat_number == flat_number,
                Flat.block == block,
            )
        )

        if existing_flat is not None:
            raise FlatAlreadyExistsError(
                "Flat number already exists in this block."
            )

        flat = Flat(
            organization_id=organization_id,
            flat_number=flat_number,
            block=block,
            floor=data.floor,
            is_active=True,
        )

        db.add(flat)
        db.commit()
        db.refresh(flat)

        return flat

    except IntegrityError as error:
        db.rollback()

        if (
            get_constraint_name(error)
            == "uq_flat_number_per_block_organization"
        ):
            raise FlatAlreadyExistsError(
                "Flat number already exists in this block."
            ) from error

        raise ResidentManagementConflictError(
            "Unable to create flat because of a database conflict."
        ) from error

    except Exception:
        db.rollback()
        raise


# ---------------------------------------------------------
# 3. Get All Flats
# ---------------------------------------------------------

def get_flats(
    db: Session,
    organization_id: UUID,
):
    validate_apartment_organization(
        db,
        organization_id,
    )

    statement = (
        select(Flat)
        .where(
            Flat.organization_id == organization_id
        )
        .order_by(
            Flat.block.asc(),
            Flat.floor.asc(),
            Flat.flat_number.asc(),
        )
    )

    return db.scalars(statement).all()


# ---------------------------------------------------------
# 4. Update Flat
# ---------------------------------------------------------

def update_flat(
    db: Session,
    organization_id: UUID,
    flat_id: UUID,
    data: FlatUpdate,
):
    try:
        validate_apartment_organization(
            db,
            organization_id,
            lock=True,
        )

        flat = get_flat_by_id(
            db,
            organization_id,
            flat_id,
            lock=True,
        )

        updates = data.model_dump(
            exclude_unset=True
        )

        new_flat_number = updates.get(
            "flat_number",
            flat.flat_number,
        )

        new_block = updates.get(
            "block",
            flat.block,
        )

        new_flat_number = new_flat_number.strip().upper()
        new_block = (new_block or "").strip().upper()

        existing_flat = db.scalar(
            select(Flat).where(
                Flat.organization_id == organization_id,
                Flat.flat_number == new_flat_number,
                Flat.block == new_block,
                Flat.id != flat.id,
            )
        )

        if existing_flat is not None:
            raise FlatAlreadyExistsError(
                "Flat number already exists in this block."
            )

        flat.flat_number = new_flat_number
        flat.block = new_block

        if "floor" in updates:
            flat.floor = updates["floor"]

        db.commit()
        db.refresh(flat)

        return flat

    except IntegrityError as error:
        db.rollback()

        if (
            get_constraint_name(error)
            == "uq_flat_number_per_block_organization"
        ):
            raise FlatAlreadyExistsError(
                "Flat number already exists in this block."
            ) from error

        raise ResidentManagementConflictError(
            "Unable to update flat because of a database conflict."
        ) from error

    except Exception:
        db.rollback()
        raise


# ---------------------------------------------------------
# 5. Get Flat Resident Counts
# ---------------------------------------------------------

def get_flat_resident_counts(
    db: Session,
    organization_id: UUID,
    flat_id: UUID,
):
    get_flat_by_id(
        db,
        organization_id,
        flat_id,
    )

    total_residents = db.scalar(
        select(func.count(ResidentProfile.id)).where(
            ResidentProfile.organization_id == organization_id,
            ResidentProfile.flat_id == flat_id,
        )
    ) or 0

    active_residents = db.scalar(
        select(func.count(ResidentProfile.id))
        .join(
            User,
            ResidentProfile.user_id == User.id,
        )
        .where(
            ResidentProfile.organization_id == organization_id,
            ResidentProfile.flat_id == flat_id,
            User.organization_id == organization_id,
            User.role == "resident",
            User.is_active.is_(True),
        )
    ) or 0

    primary_resident = db.execute(
        select(
            ResidentProfile.id,
            User.full_name,
        )
        .join(
            User,
            ResidentProfile.user_id == User.id,
        )
        .where(
            ResidentProfile.organization_id == organization_id,
            ResidentProfile.flat_id == flat_id,
            ResidentProfile.is_primary.is_(True),
            User.organization_id == organization_id,
            User.role == "resident",
            User.is_active.is_(True),
        )
    ).first()

    return {
        "total_residents": total_residents,
        "active_residents": active_residents,
        "primary_resident_id": (
            primary_resident[0]
            if primary_resident
            else None
        ),
        "primary_resident_name": (
            primary_resident[1]
            if primary_resident
            else None
        ),
    }


# ---------------------------------------------------------
# 6. Activate Flat
# ---------------------------------------------------------

def activate_flat(
    db: Session,
    organization_id: UUID,
    flat_id: UUID,
):
    try:
        validate_apartment_organization(
            db,
            organization_id,
            lock=True,
        )

        flat = get_flat_by_id(
            db,
            organization_id,
            flat_id,
            lock=True,
        )

        flat.is_active = True

        db.commit()
        db.refresh(flat)

        return flat

    except Exception:
        db.rollback()
        raise


# ---------------------------------------------------------
# 7. Deactivate Flat
# ---------------------------------------------------------

def deactivate_flat(
    db: Session,
    organization_id: UUID,
    flat_id: UUID,
):
    try:
        validate_apartment_organization(
            db,
            organization_id,
            lock=True,
        )

        flat = get_flat_by_id(
            db,
            organization_id,
            flat_id,
            lock=True,
        )

        counts = get_flat_resident_counts(
            db,
            organization_id,
            flat_id,
        )

        if counts["active_residents"] > 0:
            raise FlatHasActiveResidentsError(
                "Deactivate all active residents before "
                "deactivating this flat."
            )

        flat.is_active = False

        db.commit()
        db.refresh(flat)

        return flat

    except Exception:
        db.rollback()
        raise


# =========================================================
# RESIDENT MANAGEMENT
# =========================================================


# ---------------------------------------------------------
# 1. Get Primary Resident
# ---------------------------------------------------------

def get_primary_resident(
    db: Session,
    organization_id: UUID,
    flat_id: UUID,
):
    return db.scalar(
        select(ResidentProfile).where(
            ResidentProfile.organization_id == organization_id,
            ResidentProfile.flat_id == flat_id,
            ResidentProfile.is_primary.is_(True),
        )
    )


# ---------------------------------------------------------
# 2. Get Individual Resident
# ---------------------------------------------------------

def get_resident_by_id(
    db: Session,
    organization_id: UUID,
    resident_id: UUID,
):
    statement = (
        select(
            User,
            ResidentProfile,
            Flat,
        )
        .join(
            ResidentProfile,
            User.id == ResidentProfile.user_id,
        )
        .join(
            Flat,
            ResidentProfile.flat_id == Flat.id,
        )
        .where(
            ResidentProfile.id == resident_id,
            ResidentProfile.organization_id == organization_id,
            User.organization_id == organization_id,
            Flat.organization_id == organization_id,
            User.role == "resident",
        )
    )

    result = db.execute(statement).first()

    if result is None:
        raise ResidentNotFoundError(
            "Resident not found in this organization."
        )

    user, resident_profile, flat = result

    return user, resident_profile, flat


# ---------------------------------------------------------
# 3. Create Resident
# ---------------------------------------------------------

def create_resident(
    db: Session,
    organization_id: UUID,
    data: ResidentCreate,
):
    try:
        validate_apartment_organization(
            db,
            organization_id,
            lock=True,
        )

        flat = get_flat_by_id(
            db,
            organization_id,
            data.flat_id,
            lock=True,
        )

        if not flat.is_active:
            raise FlatInactiveError(
                "Cannot register residents in an inactive flat."
            )

        email = str(data.email).strip().lower()
        full_name = data.full_name.strip()
        resident_code = data.resident_code.strip().upper()

        existing_user = db.scalar(
            select(User).where(
                User.email == email
            )
        )

        if existing_user is not None:
            raise ResidentAlreadyExistsError(
                "Resident email is already registered."
            )

        existing_code = db.scalar(
            select(ResidentProfile).where(
                ResidentProfile.organization_id == organization_id,
                ResidentProfile.resident_code == resident_code,
            )
        )

        if existing_code is not None:
            raise ResidentCodeAlreadyExistsError(
                "Resident code already exists in this organization."
            )

        primary_resident = get_primary_resident(
            db,
            organization_id,
            flat.id,
        )

        if data.is_primary:
            if primary_resident is not None:
                primary_user = db.get(
                    User,
                    primary_resident.user_id,
                )

                if (
                    primary_user is not None
                    and primary_user.is_active
                    and primary_user.role == "resident"
                ):
                    raise PrimaryResidentError(
                        "This flat already has a primary resident."
                    )

                # Replace an inactive primary resident cleanly
                # before inserting the new primary resident.
                primary_resident.is_primary = False
                db.flush()

        else:
            if primary_resident is None:
                raise PrimaryResidentError(
                    "Register a primary resident before "
                    "registering additional residents."
                )

            primary_user = db.get(
                User,
                primary_resident.user_id,
            )

            if (
                primary_user is None
                or not primary_user.is_active
                or primary_user.role != "resident"
            ):
                raise PrimaryResidentError(
                    "This flat must have an active primary resident."
                )

        hashed_password = hash_password(
            data.password
        )

        user = User(
            organization_id=organization_id,
            full_name=full_name,
            email=email,
            password_hash=hashed_password,
            role="resident",
            is_active=True,
        )

        db.add(user)
        db.flush()

        resident_profile = ResidentProfile(
            organization_id=organization_id,
            user_id=user.id,
            flat_id=flat.id,
            resident_code=resident_code,
            phone=data.phone,
            is_primary=data.is_primary,
        )

        db.add(resident_profile)

        db.commit()

        db.refresh(user)
        db.refresh(resident_profile)
        db.refresh(flat)

        return user, resident_profile, flat

    except IntegrityError as error:
        db.rollback()
        handle_resident_integrity_error(error)

    except Exception:
        db.rollback()
        raise


# ---------------------------------------------------------
# 4. Get All Residents
# ---------------------------------------------------------

def get_residents(
    db: Session,
    organization_id: UUID,
    flat_id: UUID | None = None,
):
    validate_apartment_organization(
        db,
        organization_id,
    )

    statement = (
        select(
            User,
            ResidentProfile,
            Flat,
        )
        .join(
            ResidentProfile,
            User.id == ResidentProfile.user_id,
        )
        .join(
            Flat,
            ResidentProfile.flat_id == Flat.id,
        )
        .where(
            ResidentProfile.organization_id == organization_id,
            User.organization_id == organization_id,
            Flat.organization_id == organization_id,
            User.role == "resident",
        )
    )

    if flat_id is not None:
        get_flat_by_id(
            db,
            organization_id,
            flat_id,
        )

        statement = statement.where(
            ResidentProfile.flat_id == flat_id
        )

    statement = statement.order_by(
        Flat.block.asc(),
        Flat.flat_number.asc(),
        ResidentProfile.is_primary.desc(),
        User.full_name.asc(),
    )

    return db.execute(statement).all()


# ---------------------------------------------------------
# 5. Update Resident
# ---------------------------------------------------------

def update_resident(
    db: Session,
    organization_id: UUID,
    resident_id: UUID,
    data: ResidentUpdate,
):
    try:
        validate_apartment_organization(
            db,
            organization_id,
            lock=True,
        )

        user, resident_profile, flat = get_resident_by_id(
            db,
            organization_id,
            resident_id,
        )

        get_flat_by_id(
            db,
            organization_id,
            flat.id,
            lock=True,
        )

        updates = data.model_dump(
            exclude_unset=True
        )

        if "resident_code" in updates:
            resident_code = (
                updates["resident_code"]
                .strip()
                .upper()
            )

            existing_code = db.scalar(
                select(ResidentProfile).where(
                    ResidentProfile.organization_id == organization_id,
                    ResidentProfile.resident_code == resident_code,
                    ResidentProfile.id != resident_profile.id,
                )
            )

            if existing_code is not None:
                raise ResidentCodeAlreadyExistsError(
                    "Resident code already exists in this organization."
                )

            resident_profile.resident_code = resident_code

        if "full_name" in updates:
            user.full_name = updates["full_name"].strip()

        if "phone" in updates:
            resident_profile.phone = updates["phone"]

        db.commit()

        db.refresh(user)
        db.refresh(resident_profile)
        db.refresh(flat)

        return user, resident_profile, flat

    except IntegrityError as error:
        db.rollback()
        handle_resident_integrity_error(error)

    except Exception:
        db.rollback()
        raise


# ---------------------------------------------------------
# 6. Activate Resident
# ---------------------------------------------------------

def activate_resident(
    db: Session,
    organization_id: UUID,
    resident_id: UUID,
):
    try:
        validate_apartment_organization(
            db,
            organization_id,
            lock=True,
        )

        user, resident_profile, flat = get_resident_by_id(
            db,
            organization_id,
            resident_id,
        )

        flat = get_flat_by_id(
            db,
            organization_id,
            flat.id,
            lock=True,
        )

        if not flat.is_active:
            raise FlatInactiveError(
                "Activate the flat before activating its residents."
            )

        primary_resident = get_primary_resident(
            db,
            organization_id,
            flat.id,
        )

        if not resident_profile.is_primary:
            if primary_resident is None:
                raise PrimaryResidentError(
                    "This flat must have an active primary resident."
                )

            primary_user = db.get(
                User,
                primary_resident.user_id,
            )

            if (
                primary_user is None
                or not primary_user.is_active
                or primary_user.role != "resident"
            ):
                raise PrimaryResidentError(
                    "Activate the primary resident first."
                )

        user.is_active = True

        db.commit()

        db.refresh(user)
        db.refresh(resident_profile)
        db.refresh(flat)

        return user, resident_profile, flat

    except Exception:
        db.rollback()
        raise


# ---------------------------------------------------------
# 7. Deactivate Resident
# ---------------------------------------------------------

def deactivate_resident(
    db: Session,
    organization_id: UUID,
    resident_id: UUID,
):
    try:
        validate_apartment_organization(
            db,
            organization_id,
            lock=True,
        )

        user, resident_profile, flat = get_resident_by_id(
            db,
            organization_id,
            resident_id,
        )

        flat = get_flat_by_id(
            db,
            organization_id,
            flat.id,
            lock=True,
        )

        if resident_profile.is_primary:
            active_additional_residents = db.scalar(
                select(func.count(ResidentProfile.id))
                .join(
                    User,
                    ResidentProfile.user_id == User.id,
                )
                .where(
                    ResidentProfile.organization_id == organization_id,
                    ResidentProfile.flat_id == flat.id,
                    ResidentProfile.id != resident_profile.id,
                    User.organization_id == organization_id,
                    User.role == "resident",
                    User.is_active.is_(True),
                )
            ) or 0

            if active_additional_residents > 0:
                raise PrimaryResidentError(
                    "Transfer primary responsibility to another "
                    "active resident before deactivating "
                    "the primary resident."
                )

        user.is_active = False

        db.commit()

        db.refresh(user)
        db.refresh(resident_profile)
        db.refresh(flat)

        return user, resident_profile, flat

    except Exception:
        db.rollback()
        raise


# ---------------------------------------------------------
# 8. Transfer Primary Resident
# ---------------------------------------------------------

def transfer_primary_resident(
    db: Session,
    organization_id: UUID,
    flat_id: UUID,
    new_primary_resident_id: UUID,
):
    try:
        validate_apartment_organization(
            db,
            organization_id,
            lock=True,
        )

        flat = get_flat_by_id(
            db,
            organization_id,
            flat_id,
            lock=True,
        )

        if not flat.is_active:
            raise FlatInactiveError(
                "Cannot transfer primary responsibility "
                "in an inactive flat."
            )

        new_user, new_primary, _ = get_resident_by_id(
            db,
            organization_id,
            new_primary_resident_id,
        )

        if new_primary.flat_id != flat.id:
            raise PrimaryResidentError(
                "The new primary resident must belong "
                "to the same flat."
            )

        if not new_user.is_active:
            raise ResidentInactiveError(
                "An inactive resident cannot become "
                "the primary resident."
            )

        current_primary = get_primary_resident(
            db,
            organization_id,
            flat.id,
        )

        if (
            current_primary is not None
            and current_primary.id != new_primary.id
        ):
            current_primary.is_primary = False

            # Flush first to avoid violating the
            # partial unique primary resident index.

            db.flush()

        new_primary.is_primary = True

        db.commit()

        db.refresh(new_user)
        db.refresh(new_primary)
        db.refresh(flat)

        return new_user, new_primary, flat

    except IntegrityError as error:
        db.rollback()
        handle_resident_integrity_error(error)

    except Exception:
        db.rollback()
        raise


# =========================================================
# SECURITY GUARD MANAGEMENT (OFFICE & APARTMENT)
# =========================================================

class OrganizationAccessError(Exception):
    pass


class SecurityGuardAlreadyExistsError(Exception):
    pass


class GuardCodeAlreadyExistsError(Exception):
    pass


class SecurityGuardNotFoundError(Exception):
    pass


class SecurityGuardStatusError(Exception):
    pass


class SecurityGuardConflictError(Exception):
    pass


def validate_active_organization(
    db: Session,
    organization_id: UUID,
    lock: bool = False,
):
    statement = select(Organization).where(
        Organization.id == organization_id
    )

    if lock:
        statement = statement.with_for_update()

    organization = db.scalar(statement)

    if organization is None:
        raise OrganizationAccessError("Organization not found.")

    if organization.status != "active":
        raise OrganizationAccessError("Organization is not active.")

    return organization


def handle_security_guard_integrity_error(error: IntegrityError):
    constraint = get_constraint_name(error)

    if constraint in ("ix_users_email", "users_email_key"):
        raise SecurityGuardAlreadyExistsError(
            "Security guard email is already registered."
        ) from error

    if constraint == "uq_guard_code_per_organization":
        raise GuardCodeAlreadyExistsError(
            "Guard code already exists in this organization."
        ) from error

    raise SecurityGuardConflictError(
        "Unable to save the security guard because of a database conflict."
    ) from error


def get_security_guard_by_id(
    db: Session,
    organization_id: UUID,
    guard_id: UUID,
):
    validate_active_organization(db, organization_id)

    statement = (
        select(User, SecurityGuardProfile)
        .join(
            SecurityGuardProfile,
            User.id == SecurityGuardProfile.user_id,
        )
        .where(
            SecurityGuardProfile.id == guard_id,
            SecurityGuardProfile.organization_id == organization_id,
            User.organization_id == organization_id,
            User.role == "security_guard",
        )
    )

    record = db.execute(statement).first()

    if record is None:
        raise SecurityGuardNotFoundError(
            "Security guard not found in this organization."
        )

    return record


def create_security_guard(
    db: Session,
    organization_id: UUID,
    data: SecurityGuardCreate,
):
    try:
        validate_active_organization(db, organization_id, lock=True)

        email = str(data.email).strip().lower()
        full_name = data.full_name.strip()
        guard_code = data.guard_code.strip().upper()

        existing_user = db.scalar(
            select(User).where(User.email == email)
        )

        if existing_user is not None:
            raise SecurityGuardAlreadyExistsError(
                "Security guard email is already registered."
            )

        existing_code = db.scalar(
            select(SecurityGuardProfile).where(
                SecurityGuardProfile.organization_id == organization_id,
                SecurityGuardProfile.guard_code == guard_code,
            )
        )

        if existing_code is not None:
            raise GuardCodeAlreadyExistsError(
                "Guard code already exists in this organization."
            )

        hashed_password = hash_password(data.password)

        user = User(
            organization_id=organization_id,
            full_name=full_name,
            email=email,
            password_hash=hashed_password,
            role="security_guard",
            is_active=True,
        )

        db.add(user)
        db.flush()

        guard_profile = SecurityGuardProfile(
            organization_id=organization_id,
            user_id=user.id,
            guard_code=guard_code,
            phone=data.phone,
            assigned_gate=data.assigned_gate,
            shift=data.shift,
        )

        db.add(guard_profile)
        db.commit()

        db.refresh(user)
        db.refresh(guard_profile)

        return user, guard_profile

    except IntegrityError as error:
        db.rollback()
        handle_security_guard_integrity_error(error)

    except Exception:
        db.rollback()
        raise


def get_security_guards(
    db: Session,
    organization_id: UUID,
):
    validate_active_organization(db, organization_id)

    statement = (
        select(User, SecurityGuardProfile)
        .join(
            SecurityGuardProfile,
            User.id == SecurityGuardProfile.user_id,
        )
        .where(
            SecurityGuardProfile.organization_id == organization_id,
            User.organization_id == organization_id,
            User.role == "security_guard",
        )
        .order_by(User.created_at.desc())
    )

    return db.execute(statement).all()


def update_security_guard(
    db: Session,
    organization_id: UUID,
    guard_id: UUID,
    data: SecurityGuardUpdate,
):
    try:
        validate_active_organization(db, organization_id, lock=True)

        user, guard_profile = get_security_guard_by_id(
            db,
            organization_id,
            guard_id,
        )

        updates = data.model_dump(exclude_unset=True)

        if "guard_code" in updates:
            guard_code = updates["guard_code"].strip().upper()

            existing_code = db.scalar(
                select(SecurityGuardProfile).where(
                    SecurityGuardProfile.organization_id == organization_id,
                    SecurityGuardProfile.guard_code == guard_code,
                    SecurityGuardProfile.id != guard_profile.id,
                )
            )

            if existing_code is not None:
                raise GuardCodeAlreadyExistsError(
                    "Guard code already exists in this organization."
                )

            guard_profile.guard_code = guard_code

        if "full_name" in updates:
            user.full_name = updates["full_name"].strip()

        for field in ("phone", "assigned_gate", "shift"):
            if field in updates:
                setattr(guard_profile, field, updates[field])

        db.commit()
        db.refresh(user)
        db.refresh(guard_profile)

        return user, guard_profile

    except IntegrityError as error:
        db.rollback()
        handle_security_guard_integrity_error(error)

    except Exception:
        db.rollback()
        raise


def change_security_guard_status(
    db: Session,
    organization_id: UUID,
    guard_id: UUID,
    new_status: bool,
):
    try:
        validate_active_organization(db, organization_id, lock=True)

        user, guard_profile = get_security_guard_by_id(
            db,
            organization_id,
            guard_id,
        )

        if user.is_active == new_status:
            raise SecurityGuardStatusError(
                "Security guard is already active."
                if new_status
                else "Security guard is already inactive."
            )

        user.is_active = new_status

        db.commit()
        db.refresh(user)
        db.refresh(guard_profile)

        return user, guard_profile

    except Exception:
        db.rollback()
        raise


# =========================================================
# DIGITAL ACCESS PASS MANAGEMENT
# =========================================================

class AccessPassNotFoundError(Exception):
    pass


class AccessPassStatusError(Exception):
    pass


def _get_pass_holder_details(
    db: Session,
    user: User,
    organization: Organization,
):
    if user.role == "employee":
        profile = db.scalar(
            select(EmployeeProfile).where(
                EmployeeProfile.user_id == user.id,
                EmployeeProfile.organization_id == organization.id,
            )
        )
        if profile is None:
            return None
        return {
            "holder_name": user.full_name,
            "holder_code": profile.employee_code,
            "department_or_flat": profile.department or profile.designation,
            "organization_name": organization.name,
            "holder_active": (
                user.is_active
                and organization.status == "active"
                and organization.organization_type == "office"
            ),
        }

    if user.role == "resident":
        profile = db.scalar(
            select(ResidentProfile).where(
                ResidentProfile.user_id == user.id,
                ResidentProfile.organization_id == organization.id,
            )
        )
        if profile is None:
            return None
        flat = db.scalar(
            select(Flat).where(
                Flat.id == profile.flat_id,
                Flat.organization_id == organization.id,
            )
        )
        if flat is None:
            return None
        flat_label = (
            f"Flat {flat.flat_number} (Block {flat.block})"
            if flat.block
            else f"Flat {flat.flat_number}"
        )
        return {
            "holder_name": user.full_name,
            "holder_code": profile.resident_code,
            "department_or_flat": flat_label,
            "organization_name": organization.name,
            "holder_active": (
                user.is_active
                and organization.status == "active"
                and organization.organization_type == "apartment"
                and flat.is_active
            ),
        }

    return None


def _sync_pass_expiry(db: Session, access_pass: AccessPass):
    now = datetime.now(timezone.utc)
    if access_pass.status == "active" and access_pass.expires_at <= now:
        access_pass.status = "expired"
        db.commit()
        db.refresh(access_pass)
    return access_pass


def _build_pass_record(
    db: Session,
    access_pass: AccessPass,
):
    user = db.get(User, access_pass.user_id)
    organization = db.get(Organization, access_pass.organization_id)
    details = (
        _get_pass_holder_details(db, user, organization)
        if user and organization
        else None
    )
    return {
        "pass": access_pass,
        "holder_name": details["holder_name"] if details else (user.full_name if user else "Unknown"),
        "holder_code": details["holder_code"] if details else "—",
        "department_or_flat": details["department_or_flat"] if details else None,
        "organization_name": organization.name if organization else "Organization",
    }


def generate_access_pass(
    db: Session,
    user: User,
    expires_in_hours: int = 24,
):
    try:
        validate_active_organization(db, user.organization_id, lock=True)

        now = datetime.now(timezone.utc)

        active_passes = db.scalars(
            select(AccessPass).where(
                AccessPass.organization_id == user.organization_id,
                AccessPass.user_id == user.id,
                AccessPass.status == "active",
            )
        ).all()

        for existing in active_passes:
            if existing.expires_at <= now:
                existing.status = "expired"
            else:
                existing.status = "revoked"
                existing.revoked_at = now
                existing.revoked_by = user.id
                existing.revocation_reason = "Superseded by newly generated pass"

        db.flush()

        pass_code = f"ENT-{secrets.token_urlsafe(18)}"
        access_pass = AccessPass(
            organization_id=user.organization_id,
            user_id=user.id,
            pass_code=pass_code,
            pass_type=user.role,
            status="active",
            expires_at=now + timedelta(hours=expires_in_hours),
        )

        db.add(access_pass)
        db.commit()
        db.refresh(access_pass)

        return _build_pass_record(db, access_pass)

    except Exception:
        db.rollback()
        raise


def get_my_latest_access_pass(
    db: Session,
    user: User,
):
    validate_active_organization(db, user.organization_id)

    access_pass = db.scalar(
        select(AccessPass)
        .where(
            AccessPass.organization_id == user.organization_id,
            AccessPass.user_id == user.id,
        )
        .order_by(AccessPass.issued_at.desc())
    )

    if access_pass is None:
        raise AccessPassNotFoundError("No digital access pass has been generated yet.")

    access_pass = _sync_pass_expiry(db, access_pass)
    return _build_pass_record(db, access_pass)


def revoke_my_access_pass(
    db: Session,
    user: User,
    reason: str | None = None,
):
    try:
        validate_active_organization(db, user.organization_id, lock=True)

        access_pass = db.scalar(
            select(AccessPass)
            .where(
                AccessPass.organization_id == user.organization_id,
                AccessPass.user_id == user.id,
                AccessPass.status == "active",
            )
            .order_by(AccessPass.issued_at.desc())
        )

        if access_pass is None:
            raise AccessPassNotFoundError("No active digital access pass found to revoke.")

        now = datetime.now(timezone.utc)
        if access_pass.expires_at <= now:
            access_pass.status = "expired"
            db.commit()
            raise AccessPassStatusError("Your access pass has already expired.")

        access_pass.status = "revoked"
        access_pass.revoked_at = now
        access_pass.revoked_by = user.id
        access_pass.revocation_reason = reason or "Revoked by pass holder"

        db.commit()
        db.refresh(access_pass)

        return _build_pass_record(db, access_pass)

    except Exception:
        db.rollback()
        raise


def get_organization_access_passes(
    db: Session,
    organization_id: UUID,
):
    validate_active_organization(db, organization_id)

    passes = db.scalars(
        select(AccessPass)
        .where(AccessPass.organization_id == organization_id)
        .order_by(AccessPass.issued_at.desc())
    ).all()

    now = datetime.now(timezone.utc)
    updated = False
    for item in passes:
        if item.status == "active" and item.expires_at <= now:
            item.status = "expired"
            updated = True
    if updated:
        db.commit()

    return [_build_pass_record(db, item) for item in passes]


def admin_revoke_access_pass(
    db: Session,
    organization_id: UUID,
    pass_id: UUID,
    admin_user_id: UUID,
    reason: str | None = None,
):
    try:
        validate_active_organization(db, organization_id, lock=True)

        access_pass = db.scalar(
            select(AccessPass).where(
                AccessPass.id == pass_id,
                AccessPass.organization_id == organization_id,
            )
        )

        if access_pass is None:
            raise AccessPassNotFoundError("Access pass not found in this organization.")

        if access_pass.status == "revoked":
            raise AccessPassStatusError("Access pass is already revoked.")

        now = datetime.now(timezone.utc)
        if access_pass.status == "expired" or access_pass.expires_at <= now:
            access_pass.status = "expired"
            db.commit()
            raise AccessPassStatusError("Access pass has already expired.")

        access_pass.status = "revoked"
        access_pass.revoked_at = now
        access_pass.revoked_by = admin_user_id
        access_pass.revocation_reason = reason or "Revoked by organization admin"

        db.commit()
        db.refresh(access_pass)

        return _build_pass_record(db, access_pass)

    except Exception:
        db.rollback()
        raise


def verify_access_pass_for_guard(
    db: Session,
    guard_user: User,
    pass_code: str,
):
    validate_active_organization(db, guard_user.organization_id)
    now = datetime.now(timezone.utc)
    cleaned_code = pass_code.strip()

    access_pass = db.scalar(
        select(AccessPass).where(
            AccessPass.organization_id == guard_user.organization_id,
            AccessPass.pass_code == cleaned_code,
        )
    )

    if access_pass is None:
        return {
            "valid": False,
            "status": "invalid",
            "message": "Invalid pass code or pass does not belong to this organization.",
            "pass_code": cleaned_code,
            "verified_at": now,
        }

    access_pass = _sync_pass_expiry(db, access_pass)
    record = _build_pass_record(db, access_pass)

    if access_pass.status == "revoked":
        return {
            "valid": False,
            "status": "revoked",
            "message": access_pass.revocation_reason or "This access pass has been revoked.",
            "pass_code": access_pass.pass_code,
            "pass_type": access_pass.pass_type,
            "holder_name": record["holder_name"],
            "holder_code": record["holder_code"],
            "department_or_flat": record["department_or_flat"],
            "organization_name": record["organization_name"],
            "expires_at": access_pass.expires_at,
            "verified_at": now,
        }

    if access_pass.status == "expired":
        return {
            "valid": False,
            "status": "expired",
            "message": "This access pass has expired.",
            "pass_code": access_pass.pass_code,
            "pass_type": access_pass.pass_type,
            "holder_name": record["holder_name"],
            "holder_code": record["holder_code"],
            "department_or_flat": record["department_or_flat"],
            "organization_name": record["organization_name"],
            "expires_at": access_pass.expires_at,
            "verified_at": now,
        }

    holder = db.get(User, access_pass.user_id)
    organization = db.get(Organization, access_pass.organization_id)
    details = (
        _get_pass_holder_details(db, holder, organization)
        if holder and organization
        else None
    )

    if not details or not details["holder_active"]:
        return {
            "valid": False,
            "status": "invalid",
            "message": "Pass holder account or assigned flat is inactive.",
            "pass_code": access_pass.pass_code,
            "pass_type": access_pass.pass_type,
            "holder_name": record["holder_name"],
            "holder_code": record["holder_code"],
            "department_or_flat": record["department_or_flat"],
            "organization_name": record["organization_name"],
            "expires_at": access_pass.expires_at,
            "verified_at": now,
        }

    return {
        "valid": True,
        "status": "active",
        "message": "Access pass verified successfully.",
        "pass_code": access_pass.pass_code,
        "pass_type": access_pass.pass_type,
        "holder_name": details["holder_name"],
        "holder_code": details["holder_code"],
        "department_or_flat": details["department_or_flat"],
        "organization_name": details["organization_name"],
        "expires_at": access_pass.expires_at,
        "verified_at": now,
    }


# =========================================================
# VISITOR MANAGEMENT
# =========================================================

class VisitorNotFoundError(Exception):
    pass


class VisitorHostInvalidError(Exception):
    pass


class VisitorStatusError(Exception):
    pass


class VisitorPermissionError(Exception):
    pass


def _resolve_host_context(
    db: Session,
    organization: Organization,
    host_user_id: UUID,
):
    host = db.scalar(
        select(User).where(
            User.id == host_user_id,
            User.organization_id == organization.id,
            User.is_active.is_(True),
        )
    )

    if host is None:
        raise VisitorHostInvalidError(
            "Selected host was not found or is inactive in this organization."
        )

    if organization.organization_type == "office":
        if host.role != "employee":
            raise VisitorHostInvalidError(
                "Host must be an active employee for an office organization."
            )
        profile = db.scalar(
            select(EmployeeProfile).where(
                EmployeeProfile.user_id == host.id,
                EmployeeProfile.organization_id == organization.id,
            )
        )
        if profile is None:
            raise VisitorHostInvalidError("Host employee profile not found.")
        return {
            "host": host,
            "code": profile.employee_code,
            "detail": profile.department or profile.designation,
            "flat_id": None,
        }

    if organization.organization_type == "apartment":
        if host.role != "resident":
            raise VisitorHostInvalidError(
                "Host must be an active resident for an apartment organization."
            )
        profile = db.scalar(
            select(ResidentProfile).where(
                ResidentProfile.user_id == host.id,
                ResidentProfile.organization_id == organization.id,
            )
        )
        if profile is None:
            raise VisitorHostInvalidError("Host resident profile not found.")
        flat = db.scalar(
            select(Flat).where(
                Flat.id == profile.flat_id,
                Flat.organization_id == organization.id,
                Flat.is_active.is_(True),
            )
        )
        if flat is None:
            raise VisitorHostInvalidError(
                "Host's assigned flat is inactive."
            )
        flat_label = (
            f"Flat {flat.flat_number} (Block {flat.block})"
            if flat.block
            else f"Flat {flat.flat_number}"
        )
        return {
            "host": host,
            "code": profile.resident_code,
            "detail": flat_label,
            "flat_id": flat.id,
        }

    raise VisitorHostInvalidError("Unsupported organization type.")


def _sync_visitor_expiry(db: Session, visitor: Visitor):
    now = datetime.now(timezone.utc)
    if (
        visitor.status == "approved"
        and visitor.valid_until is not None
        and visitor.valid_until <= now
    ):
        visitor.status = "expired"
        db.commit()
        db.refresh(visitor)
    return visitor


def _build_visitor_record(
    db: Session,
    visitor: Visitor,
):
    organization = db.get(Organization, visitor.organization_id)
    host = db.get(User, visitor.host_user_id)

    host_name = host.full_name if host else "Unknown Host"
    host_code = "—"
    host_detail = None

    if host and organization:
        if host.role == "employee":
            prof = db.scalar(
                select(EmployeeProfile).where(
                    EmployeeProfile.user_id == host.id,
                    EmployeeProfile.organization_id == organization.id,
                )
            )
            if prof:
                host_code = prof.employee_code
                host_detail = prof.department or prof.designation
        elif host.role == "resident":
            prof = db.scalar(
                select(ResidentProfile).where(
                    ResidentProfile.user_id == host.id,
                    ResidentProfile.organization_id == organization.id,
                )
            )
            if prof:
                host_code = prof.resident_code
            if visitor.flat_id:
                flat = db.get(Flat, visitor.flat_id)
                if flat:
                    host_detail = (
                        f"Flat {flat.flat_number} (Block {flat.block})"
                        if flat.block
                        else f"Flat {flat.flat_number}"
                    )

    return {
        "visitor": visitor,
        "host_name": host_name,
        "host_code": host_code,
        "host_detail": host_detail,
        "organization_name": organization.name if organization else "Organization",
    }


def list_visitor_hosts(
    db: Session,
    organization_id: UUID,
):
    organization = validate_active_organization(db, organization_id)

    if organization.organization_type == "office":
        rows = db.execute(
            select(User, EmployeeProfile)
            .join(EmployeeProfile, User.id == EmployeeProfile.user_id)
            .where(
                User.organization_id == organization.id,
                EmployeeProfile.organization_id == organization.id,
                User.role == "employee",
                User.is_active.is_(True),
            )
            .order_by(User.full_name.asc())
        ).all()

        return [
            {
                "user_id": user.id,
                "full_name": user.full_name,
                "role": "employee",
                "code": profile.employee_code,
                "detail": profile.department or profile.designation,
                "flat_id": None,
            }
            for user, profile in rows
        ]

    rows = db.execute(
        select(User, ResidentProfile, Flat)
        .join(ResidentProfile, User.id == ResidentProfile.user_id)
        .join(Flat, ResidentProfile.flat_id == Flat.id)
        .where(
            User.organization_id == organization.id,
            ResidentProfile.organization_id == organization.id,
            Flat.organization_id == organization.id,
            User.role == "resident",
            User.is_active.is_(True),
            Flat.is_active.is_(True),
        )
        .order_by(Flat.block.asc(), Flat.flat_number.asc(), User.full_name.asc())
    ).all()

    return [
        {
            "user_id": user.id,
            "full_name": user.full_name,
            "role": "resident",
            "code": profile.resident_code,
            "detail": (
                f"Flat {flat.flat_number} (Block {flat.block})"
                if flat.block
                else f"Flat {flat.flat_number}"
            ),
            "flat_id": flat.id,
        }
        for user, profile, flat in rows
    ]


def pre_register_visitor(
    db: Session,
    host_user: User,
    data: VisitorPreRegisterRequest,
):
    try:
        organization = validate_active_organization(
            db, host_user.organization_id, lock=True
        )
        host_ctx = _resolve_host_context(db, organization, host_user.id)

        now = datetime.now(timezone.utc)
        base_time = data.expected_at or now
        if base_time.tzinfo is None:
            base_time = base_time.replace(tzinfo=timezone.utc)

        valid_until = max(now, base_time) + timedelta(hours=data.valid_hours)
        pass_code = f"VIS-{secrets.token_urlsafe(18)}"

        visitor = Visitor(
            organization_id=organization.id,
            host_user_id=host_user.id,
            flat_id=host_ctx["flat_id"],
            registered_by_user_id=host_user.id,
            approved_by_user_id=host_user.id,
            visitor_name=data.visitor_name.strip(),
            visitor_phone=data.visitor_phone.strip(),
            visitor_email=str(data.visitor_email).strip().lower()
            if data.visitor_email
            else None,
            purpose=data.purpose.strip(),
            visit_type="pre_registered",
            status="approved",
            visitor_pass_code=pass_code,
            expected_at=base_time,
            valid_until=valid_until,
            approved_at=now,
        )

        db.add(visitor)
        db.flush()

        create_notification(
            db=db,
            organization_id=organization.id,
            recipient_user_id=host_ctx["host"].id,
            category="visitor_walk_in",
            title="Walk-In Visitor Waiting",
            message=(
                f"{visitor.visitor_name} ({visitor.visitor_phone}) is waiting at the gate "
                f"for '{visitor.purpose}'. Please approve or decline."
            ),
        )

        db.commit()
        db.refresh(visitor)

        return _build_visitor_record(db, visitor)

    except Exception:
        db.rollback()
        raise


def register_walk_in_visitor(
    db: Session,
    guard_user: User,
    data: VisitorWalkInRequest,
):
    try:
        organization = validate_active_organization(
            db, guard_user.organization_id, lock=True
        )
        host_ctx = _resolve_host_context(db, organization, data.host_user_id)

        now = datetime.now(timezone.utc)

        visitor = Visitor(
            organization_id=organization.id,
            host_user_id=host_ctx["host"].id,
            flat_id=host_ctx["flat_id"],
            registered_by_user_id=guard_user.id,
            visitor_name=data.visitor_name.strip(),
            visitor_phone=data.visitor_phone.strip(),
            visitor_email=str(data.visitor_email).strip().lower()
            if data.visitor_email
            else None,
            purpose=data.purpose.strip(),
            visit_type="walk_in",
            status="pending",
            expected_at=now,
            valid_until=now + timedelta(hours=data.valid_hours),
        )

        db.add(visitor)
        db.flush()

        create_notification(
            db=db,
            organization_id=organization.id,
            recipient_user_id=host_ctx["host"].id,
            category="visitor_walk_in",
            title="Walk-In Visitor Waiting",
            message=(
                f"{visitor.visitor_name} ({visitor.visitor_phone}) is waiting at the gate "
                f"for '{visitor.purpose}'. Please approve or decline."
            ),
        )

        db.commit()
        db.refresh(visitor)

        return _build_visitor_record(db, visitor)

    except Exception:
        db.rollback()
        raise


def list_visitors(
    db: Session,
    organization_id: UUID,
    host_user_id: UUID | None = None,
    status_filter: str | None = None,
):
    validate_active_organization(db, organization_id)

    statement = select(Visitor).where(
        Visitor.organization_id == organization_id
    )

    if host_user_id is not None:
        statement = statement.where(Visitor.host_user_id == host_user_id)

    if status_filter:
        statement = statement.where(Visitor.status == status_filter)

    visitors = db.scalars(
        statement.order_by(Visitor.created_at.desc())
    ).all()

    now = datetime.now(timezone.utc)
    updated = False
    for v in visitors:
        if (
            v.status == "approved"
            and v.valid_until is not None
            and v.valid_until <= now
        ):
            v.status = "expired"
            updated = True
    if updated:
        db.commit()

    return [_build_visitor_record(db, v) for v in visitors]


def get_visitor_by_id(
    db: Session,
    current_user: User,
    visitor_id: UUID,
):
    validate_active_organization(db, current_user.organization_id)

    visitor = db.scalar(
        select(Visitor).where(
            Visitor.id == visitor_id,
            Visitor.organization_id == current_user.organization_id,
        )
    )

    if visitor is None:
        raise VisitorNotFoundError("Visitor not found in this organization.")

    if (
        current_user.role in ("employee", "resident")
        and visitor.host_user_id != current_user.id
    ):
        raise VisitorPermissionError(
            "You can only view visitors assigned to you."
        )

    visitor = _sync_visitor_expiry(db, visitor)
    return _build_visitor_record(db, visitor)


def approve_visitor(
    db: Session,
    actor_user: User,
    visitor_id: UUID,
    valid_hours: int = 12,
):
    try:
        validate_active_organization(db, actor_user.organization_id, lock=True)

        visitor = db.scalar(
            select(Visitor)
            .where(
                Visitor.id == visitor_id,
                Visitor.organization_id == actor_user.organization_id,
            )
            .with_for_update()
        )

        if visitor is None:
            raise VisitorNotFoundError("Visitor not found in this organization.")

        if (
            actor_user.role in ("employee", "resident")
            and visitor.host_user_id != actor_user.id
        ):
            raise VisitorPermissionError(
                "Only the assigned host or an organization admin can approve this visitor."
            )

        if visitor.status != "pending":
            raise VisitorStatusError(
                f"Cannot approve visitor with status '{visitor.status}'."
            )

        now = datetime.now(timezone.utc)
        visitor.status = "approved"
        visitor.approved_by_user_id = actor_user.id
        visitor.approved_at = now
        visitor.valid_until = now + timedelta(hours=valid_hours)
        if not visitor.visitor_pass_code:
            visitor.visitor_pass_code = f"VIS-{secrets.token_urlsafe(18)}"

        if (
            visitor.registered_by_user_id
            and visitor.registered_by_user_id != actor_user.id
        ):
            create_notification(
                db=db,
                organization_id=actor_user.organization_id,
                recipient_user_id=visitor.registered_by_user_id,
                category="visitor_approved",
                title="Walk-In Visitor Approved",
                message=(
                    f"{visitor.visitor_name} has been approved by {actor_user.full_name}. "
                    f"Pass: {visitor.visitor_pass_code}"
                ),
            )

        db.commit()
        db.refresh(visitor)

        return _build_visitor_record(db, visitor)

    except Exception:
        db.rollback()
        raise


def reject_visitor(
    db: Session,
    actor_user: User,
    visitor_id: UUID,
    reason: str | None = None,
):
    try:
        validate_active_organization(db, actor_user.organization_id, lock=True)

        visitor = db.scalar(
            select(Visitor)
            .where(
                Visitor.id == visitor_id,
                Visitor.organization_id == actor_user.organization_id,
            )
            .with_for_update()
        )

        if visitor is None:
            raise VisitorNotFoundError("Visitor not found in this organization.")

        if (
            actor_user.role in ("employee", "resident")
            and visitor.host_user_id != actor_user.id
        ):
            raise VisitorPermissionError(
                "Only the assigned host or an organization admin can reject this visitor."
            )

        if visitor.status != "pending":
            raise VisitorStatusError(
                f"Cannot reject visitor with status '{visitor.status}'."
            )

        now = datetime.now(timezone.utc)
        visitor.status = "rejected"
        visitor.rejected_at = now
        visitor.rejection_reason = reason or "Declined by host"

        if (
            visitor.registered_by_user_id
            and visitor.registered_by_user_id != actor_user.id
        ):
            create_notification(
                db=db,
                organization_id=actor_user.organization_id,
                recipient_user_id=visitor.registered_by_user_id,
                category="visitor_rejected",
                title="Walk-In Visitor Declined",
                message=(
                    f"{visitor.visitor_name} was declined by {actor_user.full_name}. "
                    f"Reason: {visitor.rejection_reason}"
                ),
            )

        db.commit()
        db.refresh(visitor)

        return _build_visitor_record(db, visitor)

    except Exception:
        db.rollback()
        raise


def cancel_visitor(
    db: Session,
    actor_user: User,
    visitor_id: UUID,
):
    try:
        validate_active_organization(db, actor_user.organization_id, lock=True)

        visitor = db.scalar(
            select(Visitor)
            .where(
                Visitor.id == visitor_id,
                Visitor.organization_id == actor_user.organization_id,
            )
            .with_for_update()
        )

        if visitor is None:
            raise VisitorNotFoundError("Visitor not found in this organization.")

        if (
            actor_user.role in ("employee", "resident")
            and visitor.host_user_id != actor_user.id
        ):
            raise VisitorPermissionError(
                "Only the assigned host or an organization admin can cancel this visitor."
            )

        if visitor.status not in ("pending", "approved"):
            raise VisitorStatusError(
                f"Cannot cancel visitor with status '{visitor.status}'."
            )

        visitor.status = "cancelled"

        db.commit()
        db.refresh(visitor)

        return _build_visitor_record(db, visitor)

    except Exception:
        db.rollback()
        raise


def verify_visitor_pass_for_guard(
    db: Session,
    guard_user: User,
    visitor_pass_code: str,
):
    validate_active_organization(db, guard_user.organization_id)
    now = datetime.now(timezone.utc)
    cleaned_code = visitor_pass_code.strip()

    visitor = db.scalar(
        select(Visitor).where(
            Visitor.organization_id == guard_user.organization_id,
            Visitor.visitor_pass_code == cleaned_code,
        )
    )

    if visitor is None:
        return {
            "valid": False,
            "status": "invalid",
            "message": "Invalid visitor pass code or pass does not belong to this organization.",
            "visitor_pass_code": cleaned_code,
            "verified_at": now,
        }

    visitor = _sync_visitor_expiry(db, visitor)
    record = _build_visitor_record(db, visitor)

    is_valid = visitor.status == "approved"
    if visitor.status == "approved":
        msg = "Visitor pass verified and approved for entry."
    elif visitor.status == "checked_in":
        msg = "Visitor is already checked in."
    elif visitor.status == "expired":
        msg = "This visitor pass has expired."
    else:
        msg = f"Visitor pass is not valid (current status: {visitor.status})."

    return {
        "valid": is_valid,
        "status": visitor.status,
        "message": msg,
        "visitor_id": visitor.id,
        "visitor_pass_code": visitor.visitor_pass_code,
        "visitor_name": visitor.visitor_name,
        "visitor_phone": visitor.visitor_phone,
        "purpose": visitor.purpose,
        "visit_type": visitor.visit_type,
        "host_name": record["host_name"],
        "host_detail": record["host_detail"],
        "organization_name": record["organization_name"],
        "valid_until": visitor.valid_until,
        "verified_at": now,
    }


# =========================================================
# ENTRY / EXIT MANAGEMENT
# =========================================================

class EntryExitNotFoundError(Exception):
    pass


class EntryExitValidationError(Exception):
    pass


class EntryExitConflictError(Exception):
    pass


def _build_entry_exit_record(db: Session, log: EntryExitLog):
    subject_name = "Unknown"
    subject_code = None
    subject_detail = None

    if log.subject_type in ("employee", "resident") and log.user_id:
        user = db.get(User, log.user_id)
        org = db.get(Organization, log.organization_id)
        if user and org:
            details = _get_pass_holder_details(db, user, org)
            if details:
                subject_name = details["holder_name"]
                subject_code = details["holder_code"]
                subject_detail = details["department_or_flat"]
            else:
                subject_name = user.full_name
    elif log.subject_type == "visitor" and log.visitor_id:
        visitor = db.get(Visitor, log.visitor_id)
        if visitor:
            subject_name = visitor.visitor_name
            subject_code = visitor.visitor_pass_code
            subject_detail = visitor.purpose

    guard = (
        db.get(User, log.recorded_by_guard_id)
        if log.recorded_by_guard_id
        else None
    )

    return {
        "log": log,
        "subject_name": subject_name,
        "subject_code": subject_code,
        "subject_detail": subject_detail,
        "recorded_by_guard_name": guard.full_name if guard else None,
    }


def _get_guard_gate(db: Session, guard_user: User, override_gate: str | None):
    if override_gate:
        return override_gate.strip()
    guard_profile = db.scalar(
        select(SecurityGuardProfile).where(
            SecurityGuardProfile.user_id == guard_user.id,
            SecurityGuardProfile.organization_id == guard_user.organization_id,
        )
    )
    return guard_profile.assigned_gate if guard_profile else None


def record_entry_exit_by_pass_code(
    db: Session,
    guard_user: User,
    data: EntryExitScanRequest,
):
    try:
        validate_active_organization(db, guard_user.organization_id, lock=True)
        now = datetime.now(timezone.utc)
        cleaned_code = data.pass_code.strip()
        gate_name = _get_guard_gate(db, guard_user, data.gate_name)

        if cleaned_code.startswith("VIS-"):
            visitor = db.scalar(
                select(Visitor)
                .where(
                    Visitor.organization_id == guard_user.organization_id,
                    Visitor.visitor_pass_code == cleaned_code,
                )
                .with_for_update()
            )
            if visitor is None:
                raise EntryExitValidationError(
                    "Invalid visitor pass code or pass does not belong to this organization."
                )

            visitor = _sync_visitor_expiry(db, visitor)

            if visitor.status == "approved":
                visitor.status = "checked_in"
                visitor.checked_in_at = now
                log = EntryExitLog(
                    organization_id=guard_user.organization_id,
                    subject_type="visitor",
                    visitor_id=visitor.id,
                    recorded_by_guard_id=guard_user.id,
                    pass_code_used=cleaned_code,
                    verification_method=data.verification_method,
                    gate_name=gate_name,
                    entry_time=now,
                    status="checked_in",
                    notes=data.notes,
                )
                db.add(log)
                create_notification(
                    db=db,
                    organization_id=guard_user.organization_id,
                    recipient_user_id=visitor.host_user_id,
                    category="entry_exit",
                    title="Visitor Checked In",
                    message=(
                        f"Your visitor {visitor.visitor_name} checked in at "
                        f"{gate_name or 'Main Gate'}."
                    ),
                )
                db.commit()
                db.refresh(log)
                return {
                    "action": "checked_in",
                    "message": f"Visitor {visitor.visitor_name} checked in.",
                    "record": _build_entry_exit_record(db, log),
                }

            if visitor.status == "checked_in":
                visitor.status = "checked_out"
                visitor.checked_out_at = now
                open_log = db.scalar(
                    select(EntryExitLog)
                    .where(
                        EntryExitLog.organization_id == guard_user.organization_id,
                        EntryExitLog.visitor_id == visitor.id,
                        EntryExitLog.status == "checked_in",
                    )
                    .order_by(EntryExitLog.entry_time.desc())
                    .with_for_update()
                )
                if open_log is not None:
                    open_log.exit_time = now
                    open_log.status = "checked_out"
                    if data.notes:
                        open_log.notes = data.notes
                    log = open_log
                else:
                    log = EntryExitLog(
                        organization_id=guard_user.organization_id,
                        subject_type="visitor",
                        visitor_id=visitor.id,
                        recorded_by_guard_id=guard_user.id,
                        pass_code_used=cleaned_code,
                        verification_method=data.verification_method,
                        gate_name=gate_name,
                        entry_time=visitor.checked_in_at or now,
                        exit_time=now,
                        status="checked_out",
                        notes=data.notes,
                    )
                    db.add(log)

                create_notification(
                    db=db,
                    organization_id=guard_user.organization_id,
                    recipient_user_id=visitor.host_user_id,
                    category="entry_exit",
                    title="Visitor Checked Out",
                    message=(
                        f"Your visitor {visitor.visitor_name} checked out at "
                        f"{gate_name or 'Main Gate'}."
                    ),
                )

                db.commit()
                db.refresh(log)
                return {
                    "action": "checked_out",
                    "message": f"Visitor {visitor.visitor_name} checked out.",
                    "record": _build_entry_exit_record(db, log),
                }

            raise EntryExitConflictError(
                f"Visitor pass cannot be used (current status: {visitor.status})."
            )

        # Member Pass (ENT-...)
        verification = verify_access_pass_for_guard(db, guard_user, cleaned_code)
        if not verification["valid"]:
            raise EntryExitValidationError(verification["message"])

        access_pass = db.scalar(
            select(AccessPass).where(
                AccessPass.organization_id == guard_user.organization_id,
                AccessPass.pass_code == cleaned_code,
            )
        )

        open_log = db.scalar(
            select(EntryExitLog)
            .where(
                EntryExitLog.organization_id == guard_user.organization_id,
                EntryExitLog.user_id == access_pass.user_id,
                EntryExitLog.status == "checked_in",
            )
            .order_by(EntryExitLog.entry_time.desc())
            .with_for_update()
        )

        if open_log is not None:
            open_log.exit_time = now
            open_log.status = "checked_out"
            if data.notes:
                open_log.notes = data.notes
            create_notification(
                db=db,
                organization_id=guard_user.organization_id,
                recipient_user_id=access_pass.user_id,
                category="entry_exit",
                title="Gate Check-Out Recorded",
                message=f"You checked out at {gate_name or 'Main Gate'}.",
            )
            db.commit()
            db.refresh(open_log)
            return {
                "action": "checked_out",
                "message": f"{verification['holder_name']} checked out.",
                "record": _build_entry_exit_record(db, open_log),
            }

        log = EntryExitLog(
            organization_id=guard_user.organization_id,
            subject_type=access_pass.pass_type,
            user_id=access_pass.user_id,
            recorded_by_guard_id=guard_user.id,
            pass_code_used=cleaned_code,
            verification_method=data.verification_method,
            gate_name=gate_name,
            entry_time=now,
            status="checked_in",
            notes=data.notes,
        )
        db.add(log)
        create_notification(
            db=db,
            organization_id=guard_user.organization_id,
            recipient_user_id=access_pass.user_id,
            category="entry_exit",
            title="Gate Check-In Recorded",
            message=f"You checked in at {gate_name or 'Main Gate'}.",
        )
        db.commit()
        db.refresh(log)
        return {
            "action": "checked_in",
            "message": f"{verification['holder_name']} checked in.",
            "record": _build_entry_exit_record(db, log),
        }

    except Exception:
        db.rollback()
        raise


def manual_check_in_subject(
    db: Session,
    guard_user: User,
    data: EntryExitManualRequest,
):
    try:
        organization = validate_active_organization(
            db, guard_user.organization_id, lock=True
        )
        now = datetime.now(timezone.utc)
        gate_name = _get_guard_gate(db, guard_user, data.gate_name)

        if data.subject_type == "visitor":
            visitor = db.scalar(
                select(Visitor)
                .where(
                    Visitor.id == data.subject_id,
                    Visitor.organization_id == organization.id,
                )
                .with_for_update()
            )
            if visitor is None:
                raise EntryExitNotFoundError("Visitor not found in this organization.")

            visitor = _sync_visitor_expiry(db, visitor)
            if visitor.status != "approved":
                raise EntryExitConflictError(
                    f"Visitor must be 'approved' to check in (current status: {visitor.status})."
                )

            visitor.status = "checked_in"
            visitor.checked_in_at = now
            log = EntryExitLog(
                organization_id=organization.id,
                subject_type="visitor",
                visitor_id=visitor.id,
                recorded_by_guard_id=guard_user.id,
                pass_code_used=visitor.visitor_pass_code,
                verification_method="manual",
                gate_name=gate_name,
                entry_time=now,
                status="checked_in",
                notes=data.notes,
            )
            db.add(log)
            db.commit()
            db.refresh(log)
            return {
                "action": "checked_in",
                "message": f"Visitor {visitor.visitor_name} manually checked in.",
                "record": _build_entry_exit_record(db, log),
            }

        # Employee or Resident manual check-in
        host_ctx = _resolve_host_context(db, organization, data.subject_id)
        target_user = host_ctx["host"]

        open_log = db.scalar(
            select(EntryExitLog)
            .where(
                EntryExitLog.organization_id == organization.id,
                EntryExitLog.user_id == target_user.id,
                EntryExitLog.status == "checked_in",
            )
            .with_for_update()
        )
        if open_log is not None:
            raise EntryExitConflictError(
                f"{target_user.full_name} is already checked in."
            )

        log = EntryExitLog(
            organization_id=organization.id,
            subject_type=target_user.role,
            user_id=target_user.id,
            recorded_by_guard_id=guard_user.id,
            verification_method="manual",
            gate_name=gate_name,
            entry_time=now,
            status="checked_in",
            notes=data.notes,
        )
        db.add(log)
        create_notification(
            db=db,
            organization_id=guard_user.organization_id,
            recipient_user_id=access_pass.user_id,
            category="entry_exit",
            title="Gate Check-In Recorded",
            message=f"You checked in at {gate_name or 'Main Gate'}.",
        )
        db.commit()
        db.refresh(log)
        return {
            "action": "checked_in",
            "message": f"{target_user.full_name} manually checked in.",
            "record": _build_entry_exit_record(db, log),
        }

    except VisitorHostInvalidError as exc:
        db.rollback()
        raise EntryExitValidationError(str(exc)) from exc
    except Exception:
        db.rollback()
        raise


def check_out_entry_log(
    db: Session,
    guard_user: User,
    log_id: UUID,
):
    try:
        validate_active_organization(db, guard_user.organization_id, lock=True)
        now = datetime.now(timezone.utc)

        log = db.scalar(
            select(EntryExitLog)
            .where(
                EntryExitLog.id == log_id,
                EntryExitLog.organization_id == guard_user.organization_id,
            )
            .with_for_update()
        )

        if log is None:
            raise EntryExitNotFoundError("Entry/exit log not found in this organization.")

        if log.status == "checked_out":
            raise EntryExitConflictError("This record is already checked out.")

        log.exit_time = now
        log.status = "checked_out"

        if log.subject_type == "visitor" and log.visitor_id:
            visitor = db.get(Visitor, log.visitor_id)
            if visitor and visitor.status == "checked_in":
                visitor.status = "checked_out"
                visitor.checked_out_at = now

        db.commit()
        db.refresh(log)

        record = _build_entry_exit_record(db, log)
        return {
            "action": "checked_out",
            "message": f"{record['subject_name']} checked out.",
            "record": record,
        }

    except Exception:
        db.rollback()
        raise


def list_entry_exit_logs(
    db: Session,
    organization_id: UUID,
    user_id: UUID | None = None,
    status_filter: str | None = None,
    subject_type: str | None = None,
):
    validate_active_organization(db, organization_id)

    statement = select(EntryExitLog).where(
        EntryExitLog.organization_id == organization_id
    )

    if user_id is not None:
        statement = statement.where(EntryExitLog.user_id == user_id)

    if status_filter:
        statement = statement.where(EntryExitLog.status == status_filter)

    if subject_type:
        statement = statement.where(EntryExitLog.subject_type == subject_type)

    logs = db.scalars(
        statement.order_by(EntryExitLog.entry_time.desc())
    ).all()

    return [_build_entry_exit_record(db, log) for log in logs]


# =========================================================
# IN-APP NOTIFICATIONS
# =========================================================

class NotificationNotFoundError(Exception):
    pass


def create_notification(
    db: Session,
    organization_id: UUID,
    recipient_user_id: UUID,
    category: str,
    title: str,
    message: str,
):
    notification = Notification(
        organization_id=organization_id,
        recipient_user_id=recipient_user_id,
        category=category,
        title=title[:150],
        message=message[:500],
    )
    db.add(notification)
    return notification


def list_my_notifications(
    db: Session,
    user: User,
    unread_only: bool = False,
):
    validate_active_organization(db, user.organization_id)

    statement = select(Notification).where(
        Notification.organization_id == user.organization_id,
        Notification.recipient_user_id == user.id,
    )

    if unread_only:
        statement = statement.where(Notification.is_read.is_(False))

    return db.scalars(
        statement.order_by(Notification.created_at.desc())
    ).all()


def get_unread_notification_count(
    db: Session,
    user: User,
):
    validate_active_organization(db, user.organization_id)

    return (
        db.scalar(
            select(func.count(Notification.id)).where(
                Notification.organization_id == user.organization_id,
                Notification.recipient_user_id == user.id,
                Notification.is_read.is_(False),
            )
        )
        or 0
    )


def mark_notification_read(
    db: Session,
    user: User,
    notification_id: UUID,
):
    try:
        validate_active_organization(db, user.organization_id)

        notification = db.scalar(
            select(Notification).where(
                Notification.id == notification_id,
                Notification.organization_id == user.organization_id,
                Notification.recipient_user_id == user.id,
            )
        )

        if notification is None:
            raise NotificationNotFoundError("Notification not found.")

        if not notification.is_read:
            notification.is_read = True
            notification.read_at = datetime.now(timezone.utc)
            db.commit()
            db.refresh(notification)

        return notification
    except Exception:
        db.rollback()
        raise


def mark_all_notifications_read(
    db: Session,
    user: User,
):
    try:
        validate_active_organization(db, user.organization_id)
        now = datetime.now(timezone.utc)

        unread = db.scalars(
            select(Notification).where(
                Notification.organization_id == user.organization_id,
                Notification.recipient_user_id == user.id,
                Notification.is_read.is_(False),
            )
        ).all()

        for item in unread:
            item.is_read = True
            item.read_at = now

        db.commit()
        return len(unread)
    except Exception:
        db.rollback()
        raise


def broadcast_organization_notification(
    db: Session,
    organization_id: UUID,
    target_group: str,
    title: str,
    message: str,
):
    try:
        organization = validate_active_organization(db, organization_id)

        role_map = {
            "all_members": ("employee", "resident", "security_guard"),
            "employees": ("employee",),
            "residents": ("resident",),
            "security_guards": ("security_guard",),
        }

        roles = role_map[target_group]
        recipients = db.scalars(
            select(User).where(
                User.organization_id == organization.id,
                User.is_active.is_(True),
                User.role.in_(roles),
            )
        ).all()

        for recipient in recipients:
            create_notification(
                db=db,
                organization_id=organization.id,
                recipient_user_id=recipient.id,
                category="announcement",
                title=title,
                message=message,
            )

        db.commit()
        return len(recipients)
    except Exception:
        db.rollback()
        raise
