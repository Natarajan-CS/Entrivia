
import logging

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import get_db, test_connection
from crud import (
    EmailAlreadyRegisteredError,
    register_organization,
)
from schemas import (
    OrganizationRegister,
    OrganizationRegisterResponse,
)


from auth import (
    authenticate_super_admin,
    authenticate_organization_admin,
    create_access_token,
    get_current_super_admin,
    get_current_organization_admin,
)
from models import User, Organization, OrganizationAdmin

from schemas import (
    SuperAdminLogin,
    TokenResponse,
    SuperAdminProfile,
    OrganizationAdminLogin,
    OrganizationAdminProfile,
)


from uuid import UUID

from approval_service import (
    list_pending_organizations,
    decide_organization,
    OrganizationNotFoundError,
    InvalidOrganizationStatusError,
    PrimaryAdminNotFoundError,
)

from schemas import (
    PendingOrganizationResponse,
    OrganizationDecisionRequest,
    OrganizationDecisionResponse,
)


from sqlalchemy import select
from schemas import OrganizationListResponse


from schemas import OrganizationStatusChangeResponse


from crud import (
    create_employee,
    EmployeeAlreadyExistsError,
    EmployeeCodeAlreadyExistsError,
)

from schemas import (
    EmployeeCreate,
    EmployeeCreateResponse,
)

from schemas import EmployeeListResponse

from schemas import EmployeeUpdate


from auth import (
    authenticate_employee,
    get_current_employee,
)

from schemas import (
    EmployeeLogin,
    EmployeeProfileResponse,
)



from production import (
    add_production_middleware,
    configure_logging,
    get_allowed_origins,
    paginate_sequence,
)

configure_logging()
logger = logging.getLogger(__name__)

# Initialize FastAPI
app = FastAPI(
    title="Entrivia API",
    description="Smart Entry and Visitor Management Platform",
    version="1.0.0",
)

# Allow configured web frontends to access FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

add_production_middleware(app)


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to Entrivia API",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "entrivia-api",
    }


# Database connection test
@app.get("/db-test")
def database_test():
    try:
        result = test_connection()

        return {
            "status": "connected",
            "database": result[0],
            "postgres_version": result[1],
        }

    except Exception:
        logger.exception("Database connection failed")

        raise HTTPException(
            status_code=503,
            detail="Database connection failed",
        )


# Organization registration endpoint
@app.post(
    "/organizations/register",
    response_model=OrganizationRegisterResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_organization(
    data: OrganizationRegister,
    db: Session = Depends(get_db),
):
    try:
        organization = register_organization(db, data)

        return OrganizationRegisterResponse(
            organization_id=organization.id,
            organization_name=organization.name,
            organization_type=organization.organization_type,
            status=organization.status,
            message=(
                "Registration submitted. "
                "Awaiting Super Admin approval."
            ),
        )

    except EmailAlreadyRegisteredError as exc:
        raise HTTPException(
            status_code=409,
            detail=str(exc),
        )

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Registration conflicts with an existing account.",
        )

    except Exception:
        logger.exception("Organization registration failed")

        raise HTTPException(
            status_code=500,
            detail="Organization registration failed.",
        )


@app.post(
    "/auth/super-admin/login",
    response_model=TokenResponse,
)
def super_admin_login(
    data: SuperAdminLogin,
    db: Session = Depends(get_db),
):
    user = authenticate_super_admin(
        db,
        str(data.email),
        data.password,
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    access_token = create_access_token(user)

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
    )


@app.get(
    "/auth/super-admin/me",
    response_model=SuperAdminProfile,
)
def super_admin_profile(
    current_user: User = Depends(get_current_super_admin),
):
    return SuperAdminProfile(
        id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        role=current_user.role,
    )


# ---------------------------------------------------------
# Organization Admin Login
# ---------------------------------------------------------

@app.post(
    "/auth/organization-admin/login",
    response_model=TokenResponse,
)
def organization_admin_login(
    data: OrganizationAdminLogin,
    db: Session = Depends(get_db),
):
    user = authenticate_organization_admin(
        db=db,
        email=str(data.email),
        password=data.password,
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials or inactive organization",
        )

    access_token = create_access_token(user)

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
    )


# ---------------------------------------------------------
# Organization Admin Profile
# ---------------------------------------------------------

@app.get(
    "/auth/organization-admin/me",
    response_model=OrganizationAdminProfile,
)
def organization_admin_profile(
    current_user: User = Depends(
        get_current_organization_admin
    ),
    db: Session = Depends(get_db),
):
    organization = db.get(
        Organization,
        current_user.organization_id,
    )

    if organization is None:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    admin_record = db.query(OrganizationAdmin).filter(
        OrganizationAdmin.user_id == current_user.id,
        OrganizationAdmin.organization_id == organization.id,
    ).first()

    if admin_record is None:
        raise HTTPException(
            status_code=403,
            detail="Organization admin record not found",
        )

    return OrganizationAdminProfile(
        id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        role=current_user.role,
        organization_id=organization.id,
        organization_name=organization.name,
        organization_type=organization.organization_type,
        organization_status=organization.status,
        is_primary_admin=admin_record.is_primary,
    )


@app.get(
    "/super-admin/organizations/pending",
    response_model=list[PendingOrganizationResponse],
)
def get_pending_organizations(
    current_user: User = Depends(get_current_super_admin),
    db: Session = Depends(get_db),
):
    records = list_pending_organizations(db)

    return [
        PendingOrganizationResponse(
            organization_id=organization.id,
            organization_name=organization.name,
            organization_type=organization.organization_type,
            organization_email=organization.email,
            status=organization.status,
            created_at=organization.created_at,
            primary_admin_name=admin.full_name,
            primary_admin_email=admin.email,
        )
        for organization, admin in records
    ]


def process_organization_decision(
    organization_id: UUID,
    decision: str,
    data: OrganizationDecisionRequest,
    current_user: User,
    db: Session,
):
    try:
        organization = decide_organization(
            db=db,
            organization_id=organization_id,
            super_admin_id=current_user.id,
            decision=decision,
            remarks=data.remarks,
        )

        return OrganizationDecisionResponse(
            organization_id=organization.id,
            organization_name=organization.name,
            status=organization.status,
            message=(
                "Organization approved successfully."
                if decision == "approved"
                else "Organization rejected successfully."
            ),
        )

    except OrganizationNotFoundError:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    except InvalidOrganizationStatusError:
        raise HTTPException(
            status_code=409,
            detail="Organization has already been reviewed.",
        )

    except PrimaryAdminNotFoundError:
        raise HTTPException(
            status_code=409,
            detail="Primary admin account not found.",
        )


@app.post(
    "/super-admin/organizations/{organization_id}/approve",
    response_model=OrganizationDecisionResponse,
)
def approve_organization(
    organization_id: UUID,
    data: OrganizationDecisionRequest,
    current_user: User = Depends(get_current_super_admin),
    db: Session = Depends(get_db),
):
    return process_organization_decision(
        organization_id,
        "approved",
        data,
        current_user,
        db,
    )


@app.post(
    "/super-admin/organizations/{organization_id}/reject",
    response_model=OrganizationDecisionResponse,
)
def reject_organization(
    organization_id: UUID,
    data: OrganizationDecisionRequest,
    current_user: User = Depends(get_current_super_admin),
    db: Session = Depends(get_db),
):
    return process_organization_decision(
        organization_id,
        "rejected",
        data,
        current_user,
        db,
    )



# ---------------------------------------------------------
# Super Admin - List All Organizations
# ---------------------------------------------------------

@app.get(
    "/super-admin/organizations",
    response_model=list[OrganizationListResponse],
)
def get_all_organizations(
    current_user: User = Depends(get_current_super_admin),
    db: Session = Depends(get_db),
):
    statement = (
        select(Organization, User)
        .outerjoin(
            OrganizationAdmin,
            (OrganizationAdmin.organization_id == Organization.id)
            & (OrganizationAdmin.is_primary.is_(True)),
        )
        .outerjoin(
            User,
            User.id == OrganizationAdmin.user_id,
        )
        .order_by(Organization.created_at.desc())
    )

    records = db.execute(statement).all()

    return [
        OrganizationListResponse(
            organization_id=organization.id,
            organization_name=organization.name,
            organization_type=organization.organization_type,
            organization_email=organization.email,
            status=organization.status,
            created_at=organization.created_at,
            primary_admin_name=(
                admin.full_name if admin else None
            ),
            primary_admin_email=(
                admin.email if admin else None
            ),
        )
        for organization, admin in records
    ]



# ---------------------------------------------------------
# Super Admin - Suspend / Reactivate Organization
# ---------------------------------------------------------

def change_organization_status(
    organization_id: UUID,
    expected_status: str,
    new_status: str,
    db: Session,
):
    organization = db.get(Organization, organization_id)

    if organization is None:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    if organization.status != expected_status:
        raise HTTPException(
            status_code=409,
            detail=(
                f"Organization must be '{expected_status}' "
                f"before changing to '{new_status}'."
            ),
        )

    organization.status = new_status

    try:
        db.commit()
        db.refresh(organization)
    except Exception:
        db.rollback()
        logger.exception("Organization status update failed")
        raise HTTPException(
            status_code=500,
            detail="Could not update organization status",
        )

    return OrganizationStatusChangeResponse(
        organization_id=organization.id,
        organization_name=organization.name,
        status=organization.status,
        message=f"Organization {new_status} successfully.",
    )


@app.post(
    "/super-admin/organizations/{organization_id}/suspend",
    response_model=OrganizationStatusChangeResponse,
)
def suspend_organization(
    organization_id: UUID,
    current_user: User = Depends(get_current_super_admin),
    db: Session = Depends(get_db),
):
    return change_organization_status(
        organization_id=organization_id,
        expected_status="active",
        new_status="suspended",
        db=db,
    )


@app.post(
    "/super-admin/organizations/{organization_id}/reactivate",
    response_model=OrganizationStatusChangeResponse,
)
def reactivate_organization(
    organization_id: UUID,
    current_user: User = Depends(get_current_super_admin),
    db: Session = Depends(get_db),
):
    return change_organization_status(
        organization_id=organization_id,
        expected_status="suspended",
        new_status="active",
        db=db,
    )



# ---------------------------------------------------------
# Organization Admin - Register Employee
# ---------------------------------------------------------

@app.post(
    "/organization-admin/employees",
    response_model=EmployeeCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_employee(
    data: EmployeeCreate,
    current_user: User = Depends(
        get_current_organization_admin
    ),
    db: Session = Depends(get_db),
):
    organization = db.get(
        Organization,
        current_user.organization_id,
    )

    if organization is None:
        raise HTTPException(
            status_code=404,
            detail="Organization not found.",
        )

    if organization.organization_type != "office":
        raise HTTPException(
            status_code=403,
            detail="Employee registration is available only for offices.",
        )

    try:
        user, employee_profile = create_employee(
            db=db,
            organization_id=organization.id,
            data=data,
        )

        return EmployeeCreateResponse(
            user_id=user.id,
            employee_profile_id=employee_profile.id,
            organization_id=organization.id,
            full_name=user.full_name,
            email=user.email,
            role=user.role,
            employee_code=employee_profile.employee_code,
            department=employee_profile.department,
            designation=employee_profile.designation,
            phone=employee_profile.phone,
            is_active=user.is_active,
            created_at=employee_profile.created_at,
            message="Employee registered successfully.",
        )

    except EmployeeAlreadyExistsError as exc:
        raise HTTPException(
            status_code=409,
            detail=str(exc),
        )

    except EmployeeCodeAlreadyExistsError as exc:
        raise HTTPException(
            status_code=409,
            detail=str(exc),
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        )

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Employee email or code already exists.",
        )


# ---------------------------------------------------------
# Organization Admin - List Employees
# ---------------------------------------------------------

from models import EmployeeProfile


@app.get(
    "/organization-admin/employees",
    response_model=list[EmployeeListResponse],
)
def get_organization_employees(
    current_user: User = Depends(
        get_current_organization_admin
    ),
    db: Session = Depends(get_db),
):
    organization = db.get(
        Organization,
        current_user.organization_id,
    )

    if organization is None:
        raise HTTPException(
            status_code=404,
            detail="Organization not found.",
        )

    if organization.organization_type != "office":
        raise HTTPException(
            status_code=403,
            detail="Employee management is available only for offices.",
        )

    statement = (
        select(User, EmployeeProfile)
        .join(
            EmployeeProfile,
            EmployeeProfile.user_id == User.id,
        )
        .where(
            User.organization_id == organization.id,
            EmployeeProfile.organization_id == organization.id,
            User.role == "employee",
        )
        .order_by(User.created_at.desc())
    )

    records = db.execute(statement).all()

    return [
        EmployeeListResponse(
            user_id=user.id,
            employee_profile_id=profile.id,
            organization_id=organization.id,
            full_name=user.full_name,
            email=user.email,
            role=user.role,
            employee_code=profile.employee_code,
            department=profile.department,
            designation=profile.designation,
            phone=profile.phone,
            is_active=user.is_active,
            created_at=profile.created_at,
        )
        for user, profile in records
    ]


# ---------------------------------------------------------
# Organization Admin - Get Employee Details
# ---------------------------------------------------------

@app.get(
    "/organization-admin/employees/{employee_id}",
    response_model=EmployeeListResponse,
)
def get_employee_details(
    employee_id: UUID,
    current_user: User = Depends(
        get_current_organization_admin
    ),
    db: Session = Depends(get_db),
):
    organization = db.get(
        Organization,
        current_user.organization_id,
    )

    if organization is None:
        raise HTTPException(
            status_code=404,
            detail="Organization not found.",
        )

    if organization.organization_type != "office":
        raise HTTPException(
            status_code=403,
            detail="Employee management is available only for offices.",
        )

    statement = (
        select(User, EmployeeProfile)
        .join(
            EmployeeProfile,
            EmployeeProfile.user_id == User.id,
        )
        .where(
            User.id == employee_id,
            User.organization_id == organization.id,
            EmployeeProfile.organization_id == organization.id,
            User.role == "employee",
        )
    )

    record = db.execute(statement).first()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Employee not found.",
        )

    user, profile = record

    return EmployeeListResponse(
        user_id=user.id,
        employee_profile_id=profile.id,
        organization_id=organization.id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        employee_code=profile.employee_code,
        department=profile.department,
        designation=profile.designation,
        phone=profile.phone,
        is_active=user.is_active,
        created_at=profile.created_at,
    )



# ---------------------------------------------------------
# Organization Admin - Update Employee
# ---------------------------------------------------------

@app.patch(
    "/organization-admin/employees/{employee_id}",
    response_model=EmployeeListResponse,
)
def update_employee(
    employee_id: UUID,
    data: EmployeeUpdate,
    current_user: User = Depends(
        get_current_organization_admin
    ),
    db: Session = Depends(get_db),
):
    organization = db.get(
        Organization,
        current_user.organization_id,
    )

    if organization is None:
        raise HTTPException(
            status_code=404,
            detail="Organization not found.",
        )

    if organization.organization_type != "office":
        raise HTTPException(
            status_code=403,
            detail="Employee management is available only for offices.",
        )

    statement = (
        select(User, EmployeeProfile)
        .join(
            EmployeeProfile,
            EmployeeProfile.user_id == User.id,
        )
        .where(
            User.id == employee_id,
            User.organization_id == organization.id,
            EmployeeProfile.organization_id == organization.id,
            User.role == "employee",
        )
    )

    record = db.execute(statement).first()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Employee not found.",
        )

    user, profile = record

    updates = data.model_dump(exclude_unset=True)

    # Validate fields that cannot be blank.
    for field in ("full_name", "employee_code"):
        if field in updates:
            value = updates[field]

            if value is None or not value.strip():
                raise HTTPException(
                    status_code=422,
                    detail=f"{field} cannot be empty.",
                )

            updates[field] = value.strip()

    # Check employee code uniqueness within this office.
    if (
        "employee_code" in updates
        and updates["employee_code"] != profile.employee_code
    ):
        duplicate = db.scalar(
            select(EmployeeProfile.id).where(
                EmployeeProfile.organization_id
                == organization.id,
                EmployeeProfile.employee_code
                == updates["employee_code"],
                EmployeeProfile.user_id != user.id,
            )
        )

        if duplicate is not None:
            raise HTTPException(
                status_code=409,
                detail="Employee code already exists.",
            )

    if "full_name" in updates:
        user.full_name = updates["full_name"]

    for field in (
        "employee_code",
        "department",
        "designation",
        "phone",
    ):
        if field in updates:
            value = updates[field]

            if isinstance(value, str):
                value = value.strip() or None

            if field == "employee_code" and value is None:
                raise HTTPException(
                    status_code=422,
                    detail="Employee code cannot be empty.",
                )

            setattr(profile, field, value)

    try:
        db.commit()
        db.refresh(user)
        db.refresh(profile)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Employee update conflicts with existing data.",
        )

    return EmployeeListResponse(
        user_id=user.id,
        employee_profile_id=profile.id,
        organization_id=organization.id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        employee_code=profile.employee_code,
        department=profile.department,
        designation=profile.designation,
        phone=profile.phone,
        is_active=user.is_active,
        created_at=profile.created_at,
    )


# ---------------------------------------------------------
# Organization Admin - Employee Activation / Deactivation
# ---------------------------------------------------------

def change_employee_status(
    employee_id: UUID,
    new_status: bool,
    current_user: User,
    db: Session,
):
    organization = db.get(
        Organization,
        current_user.organization_id,
    )

    if organization is None:
        raise HTTPException(
            status_code=404,
            detail="Organization not found.",
        )

    if organization.organization_type != "office":
        raise HTTPException(
            status_code=403,
            detail="Employee management is available only for offices.",
        )

    statement = (
        select(User, EmployeeProfile)
        .join(
            EmployeeProfile,
            EmployeeProfile.user_id == User.id,
        )
        .where(
            User.id == employee_id,
            User.organization_id == organization.id,
            EmployeeProfile.organization_id == organization.id,
            User.role == "employee",
        )
    )

    record = db.execute(statement).first()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Employee not found.",
        )

    user, profile = record

    if user.is_active == new_status:
        raise HTTPException(
            status_code=409,
            detail=(
                "Employee is already active."
                if new_status
                else "Employee is already inactive."
            ),
        )

    user.is_active = new_status

    try:
        db.commit()
        db.refresh(user)

    except Exception:
        db.rollback()
        logger.exception("Employee status update failed")

        raise HTTPException(
            status_code=500,
            detail="Could not update employee status.",
        )

    return EmployeeListResponse(
        user_id=user.id,
        employee_profile_id=profile.id,
        organization_id=organization.id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        employee_code=profile.employee_code,
        department=profile.department,
        designation=profile.designation,
        phone=profile.phone,
        is_active=user.is_active,
        created_at=profile.created_at,
    )


@app.post(
    "/organization-admin/employees/{employee_id}/deactivate",
    response_model=EmployeeListResponse,
)
def deactivate_employee(
    employee_id: UUID,
    current_user: User = Depends(
        get_current_organization_admin
    ),
    db: Session = Depends(get_db),
):
    return change_employee_status(
        employee_id=employee_id,
        new_status=False,
        current_user=current_user,
        db=db,
    )


@app.post(
    "/organization-admin/employees/{employee_id}/activate",
    response_model=EmployeeListResponse,
)
def activate_employee(
    employee_id: UUID,
    current_user: User = Depends(
        get_current_organization_admin
    ),
    db: Session = Depends(get_db),
):
    return change_employee_status(
        employee_id=employee_id,
        new_status=True,
        current_user=current_user,
        db=db,
    )


# ---------------------------------------------------------
# Employee Login
# ---------------------------------------------------------

@app.post(
    "/auth/employee/login",
    response_model=TokenResponse,
)
def employee_login(
    data: EmployeeLogin,
    db: Session = Depends(get_db),
):
    user = authenticate_employee(
        db=db,
        email=str(data.email),
        password=data.password,
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials or inactive account",
        )

    access_token = create_access_token(user)

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
    )


# ---------------------------------------------------------
# Employee Profile
# ---------------------------------------------------------

@app.get(
    "/auth/employee/me",
    response_model=EmployeeProfileResponse,
)
def employee_profile(
    current_user: User = Depends(get_current_employee),
    db: Session = Depends(get_db),
):
    organization = db.get(
        Organization,
        current_user.organization_id,
    )

    profile = db.scalar(
        select(EmployeeProfile).where(
            EmployeeProfile.user_id == current_user.id,
            EmployeeProfile.organization_id == organization.id,
        )
    )

    return EmployeeProfileResponse(
        user_id=current_user.id,
        employee_profile_id=profile.id,
        organization_id=organization.id,
        full_name=current_user.full_name,
        email=current_user.email,
        role=current_user.role,
        employee_code=profile.employee_code,
        department=profile.department,
        designation=profile.designation,
        phone=profile.phone,
        organization_name=organization.name,
        organization_type=organization.organization_type,
        is_active=current_user.is_active,
    )

# =========================================================
# Organization Admin - Flat Management
# =========================================================

import crud as flat_crud
from models import Flat
from schemas import FlatCreate, FlatUpdate, FlatResponse, FlatListResponse


def get_current_apartment_admin(
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    try:
        flat_crud.validate_apartment_organization(
            db, current_user.organization_id
        )
    except flat_crud.ApartmentAccessError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    return current_user


def execute_apartment_operation(operation, *args, **kwargs):
    try:
        return operation(*args, **kwargs)
    except flat_crud.ApartmentAccessError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except (
        flat_crud.FlatNotFoundError,
        flat_crud.ResidentNotFoundError,
    ) as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except (
        flat_crud.FlatAlreadyExistsError,
        flat_crud.FlatHasActiveResidentsError,
        flat_crud.FlatInactiveError,
        flat_crud.ResidentAlreadyExistsError,
        flat_crud.ResidentCodeAlreadyExistsError,
        flat_crud.PrimaryResidentError,
        flat_crud.ResidentInactiveError,
        flat_crud.ResidentManagementConflictError,
    ) as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


def execute_flat_operation(operation, *args, **kwargs):
    return execute_apartment_operation(operation, *args, **kwargs)


def build_flat_response(flat: Flat) -> FlatResponse:
    return FlatResponse(
        flat_id=flat.id,
        organization_id=flat.organization_id,
        flat_number=flat.flat_number,
        block=flat.block,
        floor=flat.floor,
        is_active=flat.is_active,
        created_at=flat.created_at,
    )


def build_flat_list_response(db: Session, flat: Flat) -> FlatListResponse:
    counts = flat_crud.get_flat_resident_counts(
        db, flat.organization_id, flat.id
    )
    return FlatListResponse(
        **build_flat_response(flat).model_dump(),
        **counts,
    )


@app.post(
    "/organization-admin/flats",
    response_model=FlatResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Organization Admin - Flat Management"],
)
def register_flat(
    data: FlatCreate,
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    flat = execute_flat_operation(
        flat_crud.create_flat, db, current_user.organization_id, data
    )
    return build_flat_response(flat)


@app.get(
    "/organization-admin/flats",
    response_model=list[FlatListResponse],
    tags=["Organization Admin - Flat Management"],
)
def get_organization_flats(
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    flats = execute_flat_operation(
        flat_crud.get_flats, db, current_user.organization_id
    )
    return [build_flat_list_response(db, flat) for flat in flats]


@app.get(
    "/organization-admin/flats/{flat_id}",
    response_model=FlatListResponse,
    tags=["Organization Admin - Flat Management"],
)
def get_flat_details(
    flat_id: UUID,
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    flat = execute_flat_operation(
        flat_crud.get_flat_by_id, db, current_user.organization_id, flat_id
    )
    return build_flat_list_response(db, flat)


@app.patch(
    "/organization-admin/flats/{flat_id}",
    response_model=FlatResponse,
    tags=["Organization Admin - Flat Management"],
)
def update_flat_details(
    flat_id: UUID,
    data: FlatUpdate,
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    flat = execute_flat_operation(
        flat_crud.update_flat, db, current_user.organization_id, flat_id, data
    )
    return build_flat_response(flat)


@app.post(
    "/organization-admin/flats/{flat_id}/activate",
    response_model=FlatResponse,
    tags=["Organization Admin - Flat Management"],
)
def activate_flat(
    flat_id: UUID,
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    flat = execute_flat_operation(
        flat_crud.activate_flat, db, current_user.organization_id, flat_id
    )
    return build_flat_response(flat)


@app.post(
    "/organization-admin/flats/{flat_id}/deactivate",
    response_model=FlatResponse,
    tags=["Organization Admin - Flat Management"],
)
def deactivate_flat(
    flat_id: UUID,
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    flat = execute_flat_operation(
        flat_crud.deactivate_flat, db, current_user.organization_id, flat_id
    )
    return build_flat_response(flat)


# =========================================================
# Organization Admin - Resident Management
# =========================================================

from models import ResidentProfile
from schemas import (
    ResidentCreate,
    ResidentUpdate,
    ResidentListResponse,
    ResidentCreateResponse,
    ResidentPrimaryTransfer,
)


def build_resident_response(
    user: User,
    resident_profile: ResidentProfile,
    flat: Flat,
) -> ResidentListResponse:
    return ResidentListResponse(
        user_id=user.id,
        resident_profile_id=resident_profile.id,
        organization_id=resident_profile.organization_id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        resident_code=resident_profile.resident_code,
        phone=resident_profile.phone,
        flat_id=flat.id,
        flat_number=flat.flat_number,
        block=flat.block,
        floor=flat.floor,
        is_primary=resident_profile.is_primary,
        is_active=user.is_active,
        created_at=resident_profile.created_at,
    )


@app.post(
    "/organization-admin/residents",
    response_model=ResidentCreateResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Organization Admin - Resident Management"],
)
def register_resident(
    data: ResidentCreate,
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    user, resident_profile, flat = execute_apartment_operation(
        flat_crud.create_resident, db, current_user.organization_id, data
    )
    return ResidentCreateResponse(
        **build_resident_response(user, resident_profile, flat).model_dump(),
        message="Resident registered successfully.",
    )


@app.get(
    "/organization-admin/residents",
    response_model=list[ResidentListResponse],
    tags=["Organization Admin - Resident Management"],
)
def get_organization_residents(
    flat_id: UUID | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    records = execute_apartment_operation(
        flat_crud.get_residents,
        db,
        current_user.organization_id,
        flat_id,
    )
    return paginate_sequence(
        [
            build_resident_response(user, resident_profile, flat)
            for user, resident_profile, flat in records
        ],
        limit,
        offset,
    )


@app.get(
    "/organization-admin/residents/{resident_id}",
    response_model=ResidentListResponse,
    tags=["Organization Admin - Resident Management"],
)
def get_resident_details(
    resident_id: UUID,
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    user, resident_profile, flat = execute_apartment_operation(
        flat_crud.get_resident_by_id,
        db,
        current_user.organization_id,
        resident_id,
    )
    return build_resident_response(user, resident_profile, flat)


@app.patch(
    "/organization-admin/residents/{resident_id}",
    response_model=ResidentListResponse,
    tags=["Organization Admin - Resident Management"],
)
def update_resident_details(
    resident_id: UUID,
    data: ResidentUpdate,
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    user, resident_profile, flat = execute_apartment_operation(
        flat_crud.update_resident,
        db,
        current_user.organization_id,
        resident_id,
        data,
    )
    return build_resident_response(user, resident_profile, flat)


@app.post(
    "/organization-admin/residents/{resident_id}/activate",
    response_model=ResidentListResponse,
    tags=["Organization Admin - Resident Management"],
)
def activate_resident(
    resident_id: UUID,
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    user, resident_profile, flat = execute_apartment_operation(
        flat_crud.activate_resident,
        db,
        current_user.organization_id,
        resident_id,
    )
    return build_resident_response(user, resident_profile, flat)


@app.post(
    "/organization-admin/residents/{resident_id}/deactivate",
    response_model=ResidentListResponse,
    tags=["Organization Admin - Resident Management"],
)
def deactivate_resident(
    resident_id: UUID,
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    user, resident_profile, flat = execute_apartment_operation(
        flat_crud.deactivate_resident,
        db,
        current_user.organization_id,
        resident_id,
    )
    return build_resident_response(user, resident_profile, flat)


@app.post(
    "/organization-admin/flats/{flat_id}/transfer-primary",
    response_model=ResidentListResponse,
    tags=["Organization Admin - Resident Management"],
)
def transfer_flat_primary_resident(
    flat_id: UUID,
    data: ResidentPrimaryTransfer,
    current_user: User = Depends(get_current_apartment_admin),
    db: Session = Depends(get_db),
):
    user, resident_profile, flat = execute_apartment_operation(
        flat_crud.transfer_primary_resident,
        db,
        current_user.organization_id,
        flat_id,
        data.new_primary_resident_id,
    )
    return build_resident_response(user, resident_profile, flat)


# =========================================================
# Resident Authentication
# =========================================================

from auth import (
    authenticate_resident,
    get_current_resident,
)
from schemas import (
    ResidentLogin,
    ResidentProfileResponse,
)


@app.post(
    "/auth/resident/login",
    response_model=TokenResponse,
    tags=["Resident Authentication"],
)
def resident_login(
    data: ResidentLogin,
    db: Session = Depends(get_db),
):
    user = authenticate_resident(
        db=db,
        email=str(data.email),
        password=data.password,
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials or inactive account",
        )

    access_token = create_access_token(user)

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
    )


@app.get(
    "/auth/resident/me",
    response_model=ResidentProfileResponse,
    tags=["Resident Authentication"],
)
def resident_profile(
    current_user: User = Depends(get_current_resident),
    db: Session = Depends(get_db),
):
    organization = db.get(
        Organization,
        current_user.organization_id,
    )

    profile = db.scalar(
        select(ResidentProfile).where(
            ResidentProfile.user_id == current_user.id,
            ResidentProfile.organization_id == organization.id,
        )
    )

    flat = db.scalar(
        select(Flat).where(
            Flat.id == profile.flat_id,
            Flat.organization_id == organization.id,
        )
    )

    return ResidentProfileResponse(
        user_id=current_user.id,
        resident_profile_id=profile.id,
        organization_id=organization.id,
        flat_id=flat.id,
        full_name=current_user.full_name,
        email=current_user.email,
        role=current_user.role,
        resident_code=profile.resident_code,
        phone=profile.phone,
        is_primary=profile.is_primary,
        flat_number=flat.flat_number,
        block=flat.block,
        floor=flat.floor,
        flat_is_active=flat.is_active,
        organization_name=organization.name,
        organization_type=organization.organization_type,
        is_active=current_user.is_active,
    )


# =========================================================
# Organization Admin - Security Guard Management
# =========================================================

from models import SecurityGuardProfile
from schemas import (
    SecurityGuardCreate,
    SecurityGuardUpdate,
    SecurityGuardListResponse,
    SecurityGuardCreateResponse,
)


def execute_security_guard_operation(operation, *args, **kwargs):
    try:
        return operation(*args, **kwargs)
    except flat_crud.OrganizationAccessError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except flat_crud.SecurityGuardNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except (
        flat_crud.SecurityGuardAlreadyExistsError,
        flat_crud.GuardCodeAlreadyExistsError,
        flat_crud.SecurityGuardStatusError,
        flat_crud.SecurityGuardConflictError,
    ) as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


def build_security_guard_response(
    user: User,
    guard_profile: SecurityGuardProfile,
) -> SecurityGuardListResponse:
    return SecurityGuardListResponse(
        user_id=user.id,
        guard_profile_id=guard_profile.id,
        organization_id=guard_profile.organization_id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        guard_code=guard_profile.guard_code,
        phone=guard_profile.phone,
        assigned_gate=guard_profile.assigned_gate,
        shift=guard_profile.shift,
        is_active=user.is_active,
        created_at=guard_profile.created_at,
    )


@app.post(
    "/organization-admin/security-guards",
    response_model=SecurityGuardCreateResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Organization Admin - Security Guard Management"],
)
def register_security_guard(
    data: SecurityGuardCreate,
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    user, guard_profile = execute_security_guard_operation(
        flat_crud.create_security_guard,
        db,
        current_user.organization_id,
        data,
    )
    return SecurityGuardCreateResponse(
        **build_security_guard_response(user, guard_profile).model_dump(),
        message="Security guard registered successfully.",
    )


@app.get(
    "/organization-admin/security-guards",
    response_model=list[SecurityGuardListResponse],
    tags=["Organization Admin - Security Guard Management"],
)
def get_organization_security_guards(
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    records = execute_security_guard_operation(
        flat_crud.get_security_guards,
        db,
        current_user.organization_id,
    )
    return [
        build_security_guard_response(user, guard_profile)
        for user, guard_profile in records
    ]


@app.get(
    "/organization-admin/security-guards/{guard_id}",
    response_model=SecurityGuardListResponse,
    tags=["Organization Admin - Security Guard Management"],
)
def get_security_guard_details(
    guard_id: UUID,
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    user, guard_profile = execute_security_guard_operation(
        flat_crud.get_security_guard_by_id,
        db,
        current_user.organization_id,
        guard_id,
    )
    return build_security_guard_response(user, guard_profile)


@app.patch(
    "/organization-admin/security-guards/{guard_id}",
    response_model=SecurityGuardListResponse,
    tags=["Organization Admin - Security Guard Management"],
)
def update_security_guard_details(
    guard_id: UUID,
    data: SecurityGuardUpdate,
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    user, guard_profile = execute_security_guard_operation(
        flat_crud.update_security_guard,
        db,
        current_user.organization_id,
        guard_id,
        data,
    )
    return build_security_guard_response(user, guard_profile)


@app.post(
    "/organization-admin/security-guards/{guard_id}/activate",
    response_model=SecurityGuardListResponse,
    tags=["Organization Admin - Security Guard Management"],
)
def activate_security_guard(
    guard_id: UUID,
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    user, guard_profile = execute_security_guard_operation(
        flat_crud.change_security_guard_status,
        db,
        current_user.organization_id,
        guard_id,
        True,
    )
    return build_security_guard_response(user, guard_profile)


@app.post(
    "/organization-admin/security-guards/{guard_id}/deactivate",
    response_model=SecurityGuardListResponse,
    tags=["Organization Admin - Security Guard Management"],
)
def deactivate_security_guard(
    guard_id: UUID,
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    user, guard_profile = execute_security_guard_operation(
        flat_crud.change_security_guard_status,
        db,
        current_user.organization_id,
        guard_id,
        False,
    )
    return build_security_guard_response(user, guard_profile)


# =========================================================
# Security Guard Authentication
# =========================================================

from auth import (
    authenticate_security_guard,
    get_current_security_guard,
)
from schemas import (
    SecurityGuardLogin,
    SecurityGuardProfileResponse,
)


@app.post(
    "/auth/security-guard/login",
    response_model=TokenResponse,
    tags=["Security Guard Authentication"],
)
def security_guard_login(
    data: SecurityGuardLogin,
    db: Session = Depends(get_db),
):
    user = authenticate_security_guard(
        db=db,
        email=str(data.email),
        password=data.password,
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials or inactive account",
        )

    access_token = create_access_token(user)

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
    )


@app.get(
    "/auth/security-guard/me",
    response_model=SecurityGuardProfileResponse,
    tags=["Security Guard Authentication"],
)
def security_guard_profile(
    current_user: User = Depends(get_current_security_guard),
    db: Session = Depends(get_db),
):
    organization = db.get(
        Organization,
        current_user.organization_id,
    )

    profile = db.scalar(
        select(SecurityGuardProfile).where(
            SecurityGuardProfile.user_id == current_user.id,
            SecurityGuardProfile.organization_id == organization.id,
        )
    )

    return SecurityGuardProfileResponse(
        user_id=current_user.id,
        guard_profile_id=profile.id,
        organization_id=organization.id,
        full_name=current_user.full_name,
        email=current_user.email,
        role=current_user.role,
        guard_code=profile.guard_code,
        phone=profile.phone,
        assigned_gate=profile.assigned_gate,
        shift=profile.shift,
        organization_name=organization.name,
        organization_type=organization.organization_type,
        is_active=current_user.is_active,
    )


# =========================================================
# Digital QR Access Passes
# =========================================================

from auth import get_current_pass_holder
from schemas import (
    AccessPassGenerateRequest,
    AccessPassRevokeRequest,
    AccessPassResponse,
    AccessPassVerifyRequest,
    AccessPassVerifyResponse,
)


def execute_access_pass_operation(operation, *args, **kwargs):
    try:
        return operation(*args, **kwargs)
    except flat_crud.OrganizationAccessError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except flat_crud.AccessPassNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except flat_crud.AccessPassStatusError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


def build_access_pass_response(record: dict) -> AccessPassResponse:
    access_pass = record["pass"]
    return AccessPassResponse(
        pass_id=access_pass.id,
        organization_id=access_pass.organization_id,
        user_id=access_pass.user_id,
        pass_code=access_pass.pass_code,
        pass_type=access_pass.pass_type,
        status=access_pass.status,
        holder_name=record["holder_name"],
        holder_code=record["holder_code"],
        department_or_flat=record["department_or_flat"],
        organization_name=record["organization_name"],
        issued_at=access_pass.issued_at,
        expires_at=access_pass.expires_at,
        revoked_at=access_pass.revoked_at,
        revocation_reason=access_pass.revocation_reason,
    )


@app.post(
    "/access-passes/me/generate",
    response_model=AccessPassResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Digital Access Passes"],
)
def generate_my_access_pass(
    data: AccessPassGenerateRequest = AccessPassGenerateRequest(),
    current_user: User = Depends(get_current_pass_holder),
    db: Session = Depends(get_db),
):
    record = execute_access_pass_operation(
        flat_crud.generate_access_pass,
        db,
        current_user,
        data.expires_in_hours,
    )
    return build_access_pass_response(record)


@app.get(
    "/access-passes/me",
    response_model=AccessPassResponse,
    tags=["Digital Access Passes"],
)
def get_my_access_pass(
    current_user: User = Depends(get_current_pass_holder),
    db: Session = Depends(get_db),
):
    record = execute_access_pass_operation(
        flat_crud.get_my_latest_access_pass,
        db,
        current_user,
    )
    return build_access_pass_response(record)


@app.post(
    "/access-passes/me/revoke",
    response_model=AccessPassResponse,
    tags=["Digital Access Passes"],
)
def revoke_my_access_pass_endpoint(
    data: AccessPassRevokeRequest = AccessPassRevokeRequest(),
    current_user: User = Depends(get_current_pass_holder),
    db: Session = Depends(get_db),
):
    record = execute_access_pass_operation(
        flat_crud.revoke_my_access_pass,
        db,
        current_user,
        data.reason,
    )
    return build_access_pass_response(record)


@app.get(
    "/organization-admin/access-passes",
    response_model=list[AccessPassResponse],
    tags=["Organization Admin - Access Passes"],
)
def list_organization_access_passes(
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    records = execute_access_pass_operation(
        flat_crud.get_organization_access_passes,
        db,
        current_user.organization_id,
    )
    return [build_access_pass_response(record) for record in records]


@app.post(
    "/organization-admin/access-passes/{pass_id}/revoke",
    response_model=AccessPassResponse,
    tags=["Organization Admin - Access Passes"],
)
def admin_revoke_access_pass_endpoint(
    pass_id: UUID,
    data: AccessPassRevokeRequest = AccessPassRevokeRequest(),
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    record = execute_access_pass_operation(
        flat_crud.admin_revoke_access_pass,
        db,
        current_user.organization_id,
        pass_id,
        current_user.id,
        data.reason,
    )
    return build_access_pass_response(record)


@app.post(
    "/security-guard/access-passes/verify",
    response_model=AccessPassVerifyResponse,
    tags=["Security Guard - QR Verification"],
)
def verify_access_pass_endpoint(
    data: AccessPassVerifyRequest,
    current_user: User = Depends(get_current_security_guard),
    db: Session = Depends(get_db),
):
    result = execute_access_pass_operation(
        flat_crud.verify_access_pass_for_guard,
        db,
        current_user,
        data.pass_code,
    )
    return AccessPassVerifyResponse(**result)


# =========================================================
# Visitor Management
# =========================================================

from auth import (
    get_current_guard_or_admin,
    get_current_host_or_admin,
    get_current_org_member,
)
from schemas import (
    VisitorHostResponse,
    VisitorPreRegisterRequest,
    VisitorWalkInRequest,
    VisitorApproveRequest,
    VisitorRejectRequest,
    VisitorResponse,
    VisitorVerifyRequest,
    VisitorVerifyResponse,
)


def execute_visitor_operation(operation, *args, **kwargs):
    try:
        return operation(*args, **kwargs)
    except (
        flat_crud.OrganizationAccessError,
        flat_crud.VisitorPermissionError,
    ) as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except flat_crud.VisitorNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except (
        flat_crud.VisitorHostInvalidError,
        flat_crud.VisitorStatusError,
    ) as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


def build_visitor_response(record: dict) -> VisitorResponse:
    visitor = record["visitor"]
    return VisitorResponse(
        visitor_id=visitor.id,
        organization_id=visitor.organization_id,
        host_user_id=visitor.host_user_id,
        flat_id=visitor.flat_id,
        host_name=record["host_name"],
        host_code=record["host_code"],
        host_detail=record["host_detail"],
        visitor_name=visitor.visitor_name,
        visitor_phone=visitor.visitor_phone,
        visitor_email=visitor.visitor_email,
        purpose=visitor.purpose,
        visit_type=visitor.visit_type,
        status=visitor.status,
        visitor_pass_code=visitor.visitor_pass_code,
        expected_at=visitor.expected_at,
        valid_until=visitor.valid_until,
        approved_at=visitor.approved_at,
        rejected_at=visitor.rejected_at,
        rejection_reason=visitor.rejection_reason,
        checked_in_at=visitor.checked_in_at,
        checked_out_at=visitor.checked_out_at,
        created_at=visitor.created_at,
    )


@app.get(
    "/visitors/hosts",
    response_model=list[VisitorHostResponse],
    tags=["Visitor Management"],
)
def get_available_visitor_hosts(
    current_user: User = Depends(get_current_guard_or_admin),
    db: Session = Depends(get_db),
):
    return execute_visitor_operation(
        flat_crud.list_visitor_hosts,
        db,
        current_user.organization_id,
    )


@app.post(
    "/visitors/pre-register",
    response_model=VisitorResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Visitor Management"],
)
def pre_register_visitor_endpoint(
    data: VisitorPreRegisterRequest,
    current_user: User = Depends(get_current_pass_holder),
    db: Session = Depends(get_db),
):
    record = execute_visitor_operation(
        flat_crud.pre_register_visitor,
        db,
        current_user,
        data,
    )
    return build_visitor_response(record)


@app.post(
    "/security-guard/visitors/walk-in",
    response_model=VisitorResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Visitor Management"],
)
def register_walk_in_visitor_endpoint(
    data: VisitorWalkInRequest,
    current_user: User = Depends(get_current_security_guard),
    db: Session = Depends(get_db),
):
    record = execute_visitor_operation(
        flat_crud.register_walk_in_visitor,
        db,
        current_user,
        data,
    )
    return build_visitor_response(record)


@app.get(
    "/visitors/me",
    response_model=list[VisitorResponse],
    tags=["Visitor Management"],
)
def get_my_visitors(
    status_filter: str | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_pass_holder),
    db: Session = Depends(get_db),
):
    records = execute_visitor_operation(
        flat_crud.list_visitors,
        db,
        current_user.organization_id,
        current_user.id,
        status_filter,
    )
    return paginate_sequence(
        [build_visitor_response(record) for record in records],
        limit,
        offset,
    )


@app.get(
    "/security-guard/visitors",
    response_model=list[VisitorResponse],
    tags=["Visitor Management"],
)
def get_guard_visitors(
    status_filter: str | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_security_guard),
    db: Session = Depends(get_db),
):
    records = execute_visitor_operation(
        flat_crud.list_visitors,
        db,
        current_user.organization_id,
        None,
        status_filter,
    )
    return paginate_sequence(
        [build_visitor_response(record) for record in records],
        limit,
        offset,
    )


@app.get(
    "/organization-admin/visitors",
    response_model=list[VisitorResponse],
    tags=["Visitor Management"],
)
def get_organization_visitors(
    status_filter: str | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    records = execute_visitor_operation(
        flat_crud.list_visitors,
        db,
        current_user.organization_id,
        None,
        status_filter,
    )
    return paginate_sequence(
        [build_visitor_response(record) for record in records],
        limit,
        offset,
    )


@app.get(
    "/visitors/{visitor_id}",
    response_model=VisitorResponse,
    tags=["Visitor Management"],
)
def get_visitor_details(
    visitor_id: UUID,
    current_user: User = Depends(get_current_org_member),
    db: Session = Depends(get_db),
):
    record = execute_visitor_operation(
        flat_crud.get_visitor_by_id,
        db,
        current_user,
        visitor_id,
    )
    return build_visitor_response(record)


@app.post(
    "/visitors/{visitor_id}/approve",
    response_model=VisitorResponse,
    tags=["Visitor Management"],
)
def approve_visitor_endpoint(
    visitor_id: UUID,
    data: VisitorApproveRequest = VisitorApproveRequest(),
    current_user: User = Depends(get_current_host_or_admin),
    db: Session = Depends(get_db),
):
    record = execute_visitor_operation(
        flat_crud.approve_visitor,
        db,
        current_user,
        visitor_id,
        data.valid_hours,
    )
    return build_visitor_response(record)


@app.post(
    "/visitors/{visitor_id}/reject",
    response_model=VisitorResponse,
    tags=["Visitor Management"],
)
def reject_visitor_endpoint(
    visitor_id: UUID,
    data: VisitorRejectRequest = VisitorRejectRequest(),
    current_user: User = Depends(get_current_host_or_admin),
    db: Session = Depends(get_db),
):
    record = execute_visitor_operation(
        flat_crud.reject_visitor,
        db,
        current_user,
        visitor_id,
        data.reason,
    )
    return build_visitor_response(record)


@app.post(
    "/visitors/{visitor_id}/cancel",
    response_model=VisitorResponse,
    tags=["Visitor Management"],
)
def cancel_visitor_endpoint(
    visitor_id: UUID,
    current_user: User = Depends(get_current_host_or_admin),
    db: Session = Depends(get_db),
):
    record = execute_visitor_operation(
        flat_crud.cancel_visitor,
        db,
        current_user,
        visitor_id,
    )
    return build_visitor_response(record)


@app.post(
    "/security-guard/visitors/verify",
    response_model=VisitorVerifyResponse,
    tags=["Visitor Management"],
)
def verify_visitor_pass_endpoint(
    data: VisitorVerifyRequest,
    current_user: User = Depends(get_current_security_guard),
    db: Session = Depends(get_db),
):
    result = execute_visitor_operation(
        flat_crud.verify_visitor_pass_for_guard,
        db,
        current_user,
        data.visitor_pass_code,
    )
    return VisitorVerifyResponse(**result)


# =========================================================
# Entry / Exit Management
# =========================================================

from schemas import (
    EntryExitScanRequest,
    EntryExitManualRequest,
    EntryExitLogResponse,
    EntryExitScanResponse,
)


def execute_entry_exit_operation(operation, *args, **kwargs):
    try:
        return operation(*args, **kwargs)
    except flat_crud.OrganizationAccessError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except flat_crud.EntryExitNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except (
        flat_crud.EntryExitValidationError,
        flat_crud.EntryExitConflictError,
    ) as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


def build_entry_exit_response(record: dict) -> EntryExitLogResponse:
    log = record["log"]
    return EntryExitLogResponse(
        log_id=log.id,
        organization_id=log.organization_id,
        subject_type=log.subject_type,
        user_id=log.user_id,
        visitor_id=log.visitor_id,
        subject_name=record["subject_name"],
        subject_code=record["subject_code"],
        subject_detail=record["subject_detail"],
        recorded_by_guard_name=record["recorded_by_guard_name"],
        pass_code_used=log.pass_code_used,
        verification_method=log.verification_method,
        gate_name=log.gate_name,
        entry_time=log.entry_time,
        exit_time=log.exit_time,
        status=log.status,
        notes=log.notes,
    )


@app.post(
    "/security-guard/entry-exit/scan",
    response_model=EntryExitScanResponse,
    tags=["Entry & Exit Management"],
)
def scan_entry_exit_endpoint(
    data: EntryExitScanRequest,
    current_user: User = Depends(get_current_security_guard),
    db: Session = Depends(get_db),
):
    result = execute_entry_exit_operation(
        flat_crud.record_entry_exit_by_pass_code,
        db,
        current_user,
        data,
    )
    return EntryExitScanResponse(
        action=result["action"],
        message=result["message"],
        log=build_entry_exit_response(result["record"]),
    )


@app.post(
    "/security-guard/entry-exit/manual-check-in",
    response_model=EntryExitScanResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Entry & Exit Management"],
)
def manual_check_in_endpoint(
    data: EntryExitManualRequest,
    current_user: User = Depends(get_current_security_guard),
    db: Session = Depends(get_db),
):
    result = execute_entry_exit_operation(
        flat_crud.manual_check_in_subject,
        db,
        current_user,
        data,
    )
    return EntryExitScanResponse(
        action=result["action"],
        message=result["message"],
        log=build_entry_exit_response(result["record"]),
    )


@app.post(
    "/security-guard/entry-exit/{log_id}/check-out",
    response_model=EntryExitScanResponse,
    tags=["Entry & Exit Management"],
)
def check_out_log_endpoint(
    log_id: UUID,
    current_user: User = Depends(get_current_security_guard),
    db: Session = Depends(get_db),
):
    result = execute_entry_exit_operation(
        flat_crud.check_out_entry_log,
        db,
        current_user,
        log_id,
    )
    return EntryExitScanResponse(
        action=result["action"],
        message=result["message"],
        log=build_entry_exit_response(result["record"]),
    )


@app.get(
    "/security-guard/entry-exit",
    response_model=list[EntryExitLogResponse],
    tags=["Entry & Exit Management"],
)
def get_guard_entry_exit_logs(
    status_filter: str | None = None,
    subject_type: str | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_security_guard),
    db: Session = Depends(get_db),
):
    records = execute_entry_exit_operation(
        flat_crud.list_entry_exit_logs,
        db,
        current_user.organization_id,
        None,
        status_filter,
        subject_type,
    )
    return paginate_sequence(
        [build_entry_exit_response(record) for record in records],
        limit,
        offset,
    )


@app.get(
    "/entry-exit/me",
    response_model=list[EntryExitLogResponse],
    tags=["Entry & Exit Management"],
)
def get_my_entry_exit_logs(
    status_filter: str | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_pass_holder),
    db: Session = Depends(get_db),
):
    records = execute_entry_exit_operation(
        flat_crud.list_entry_exit_logs,
        db,
        current_user.organization_id,
        current_user.id,
        status_filter,
        None,
    )
    return paginate_sequence(
        [build_entry_exit_response(record) for record in records],
        limit,
        offset,
    )


@app.get(
    "/organization-admin/entry-exit",
    response_model=list[EntryExitLogResponse],
    tags=["Entry & Exit Management"],
)
def get_organization_entry_exit_logs(
    status_filter: str | None = None,
    subject_type: str | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    records = execute_entry_exit_operation(
        flat_crud.list_entry_exit_logs,
        db,
        current_user.organization_id,
        None,
        status_filter,
        subject_type,
    )
    return paginate_sequence(
        [build_entry_exit_response(record) for record in records],
        limit,
        offset,
    )


# =========================================================
# In-App Notifications
# =========================================================

from schemas import (
    NotificationResponse,
    NotificationUnreadCountResponse,
    NotificationBroadcastRequest,
    NotificationBroadcastResponse,
)


def execute_notification_operation(operation, *args, **kwargs):
    try:
        return operation(*args, **kwargs)
    except flat_crud.OrganizationAccessError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except flat_crud.NotificationNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


def build_notification_response(notification) -> NotificationResponse:
    return NotificationResponse(
        notification_id=notification.id,
        organization_id=notification.organization_id,
        recipient_user_id=notification.recipient_user_id,
        category=notification.category,
        title=notification.title,
        message=notification.message,
        is_read=notification.is_read,
        read_at=notification.read_at,
        created_at=notification.created_at,
    )


@app.get(
    "/notifications/me",
    response_model=list[NotificationResponse],
    tags=["Notifications"],
)
def get_my_notifications(
    unread_only: bool = False,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_org_member),
    db: Session = Depends(get_db),
):
    items = execute_notification_operation(
        flat_crud.list_my_notifications,
        db,
        current_user,
        unread_only,
    )
    return paginate_sequence(
        [build_notification_response(item) for item in items],
        limit,
        offset,
    )


@app.get(
    "/notifications/me/unread-count",
    response_model=NotificationUnreadCountResponse,
    tags=["Notifications"],
)
def get_my_unread_notification_count(
    current_user: User = Depends(get_current_org_member),
    db: Session = Depends(get_db),
):
    count = execute_notification_operation(
        flat_crud.get_unread_notification_count,
        db,
        current_user,
    )
    return NotificationUnreadCountResponse(unread_count=count)


@app.post(
    "/notifications/{notification_id}/read",
    response_model=NotificationResponse,
    tags=["Notifications"],
)
def mark_my_notification_read(
    notification_id: UUID,
    current_user: User = Depends(get_current_org_member),
    db: Session = Depends(get_db),
):
    item = execute_notification_operation(
        flat_crud.mark_notification_read,
        db,
        current_user,
        notification_id,
    )
    return build_notification_response(item)


@app.post(
    "/notifications/me/read-all",
    tags=["Notifications"],
)
def mark_all_my_notifications_read(
    current_user: User = Depends(get_current_org_member),
    db: Session = Depends(get_db),
):
    marked_count = execute_notification_operation(
        flat_crud.mark_all_notifications_read,
        db,
        current_user,
    )
    return {
        "marked_count": marked_count,
        "message": "All notifications marked as read.",
    }


@app.post(
    "/organization-admin/notifications/broadcast",
    response_model=NotificationBroadcastResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Notifications"],
)
def broadcast_notification_endpoint(
    data: NotificationBroadcastRequest,
    current_user: User = Depends(get_current_organization_admin),
    db: Session = Depends(get_db),
):
    sent_count = execute_notification_operation(
        flat_crud.broadcast_organization_notification,
        db,
        current_user.organization_id,
        data.target_group,
        data.title,
        data.message,
    )
    return NotificationBroadcastResponse(
        sent_count=sent_count,
        message=f"Notification sent to {sent_count} recipient(s).",
    )
