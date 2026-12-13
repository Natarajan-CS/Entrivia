
import os
from datetime import datetime, timedelta, timezone
from uuid import UUID

import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jwt.exceptions import InvalidTokenError
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import get_db
from models import User, Organization
from security import verify_password


load_dotenv()

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
JWT_ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

if not JWT_SECRET_KEY or len(JWT_SECRET_KEY) < 32:
    raise RuntimeError(
        "JWT_SECRET_KEY must be set to a strong secret in .env"
    )

bearer_scheme = HTTPBearer(auto_error=False)


# ---------------------------------------------------------
# 1. Authenticate Super Admin
# ---------------------------------------------------------

def authenticate_super_admin(
    db: Session,
    email: str,
    password: str,
):
    user = db.scalar(
        select(User).where(
            User.email == email.strip().lower(),
            User.role == "super_admin",
            User.is_active.is_(True),
            User.organization_id.is_(None),
        )
    )

    if user is None:
        return None

    if not verify_password(password, user.password_hash):
        return None

    return user


# ---------------------------------------------------------
# 2. Authenticate Organization Admin
# ---------------------------------------------------------

def authenticate_organization_admin(
    db: Session,
    email: str,
    password: str,
):
    user = db.scalar(
        select(User).where(
            User.email == email.strip().lower(),
            User.role == "org_admin",
            User.is_active.is_(True),
            User.organization_id.is_not(None),
        )
    )

    if user is None:
        return None

    if not verify_password(password, user.password_hash):
        return None

    organization = db.get(
        Organization,
        user.organization_id
    )

    if organization is None:
        return None

    if organization.status != "active":
        return None

    return user


# ---------------------------------------------------------
# 3. Generate JWT Access Token
# ---------------------------------------------------------

def create_access_token(user: User) -> str:
    now = datetime.now(timezone.utc)

    payload = {
        "sub": str(user.id),
        "type": "access",
        "iat": now,
        "exp": now + timedelta(
            minutes=ACCESS_TOKEN_EXPIRE_MINUTES
        ),
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )


# ---------------------------------------------------------
# 4. Decode and Validate JWT
# ---------------------------------------------------------

def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        bearer_scheme
    ),
    db: Session = Depends(get_db),
):
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None:
        raise unauthorized

    if credentials.scheme.lower() != "bearer":
        raise unauthorized

    try:
        payload = jwt.decode(
            credentials.credentials,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM],
            options={"require": ["sub", "exp", "iat"]},
        )

        if payload.get("type") != "access":
            raise unauthorized

        user_id = UUID(payload["sub"])

    except (InvalidTokenError, ValueError, TypeError, KeyError):
        raise unauthorized

    user = db.get(User, user_id)

    if user is None or not user.is_active:
        raise unauthorized

    return user


# ---------------------------------------------------------
# 5. Protect Super Admin Endpoints
# ---------------------------------------------------------

def get_current_super_admin(
    user: User = Depends(get_current_user),
):
    if (
        user.role != "super_admin"
        or user.organization_id is not None
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super Admin access required",
        )

    return user


# ---------------------------------------------------------
# 6. Protect Organization Admin Endpoints
# ---------------------------------------------------------

def get_current_organization_admin(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if (
        user.role != "org_admin"
        or user.organization_id is None
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization Admin access required",
        )

    organization = db.get(
        Organization,
        user.organization_id
    )

    if organization is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization not found",
        )

    if organization.status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization is not active",
        )

    return user


# ---------------------------------------------------------
# 7. Authenticate Employee
# ---------------------------------------------------------

def authenticate_employee(
    db: Session,
    email: str,
    password: str,
):
    from models import EmployeeProfile

    user = db.scalar(
        select(User).where(
            User.email == email.strip().lower(),
            User.role == "employee",
            User.is_active.is_(True),
            User.organization_id.is_not(None),
        )
    )

    if user is None:
        return None

    if not verify_password(password, user.password_hash):
        return None

    organization = db.get(
        Organization,
        user.organization_id,
    )

    if (
        organization is None
        or organization.status != "active"
        or organization.organization_type != "office"
    ):
        return None

    profile = db.scalar(
        select(EmployeeProfile).where(
            EmployeeProfile.user_id == user.id,
            EmployeeProfile.organization_id == organization.id,
        )
    )

    if profile is None:
        return None

    return user


# ---------------------------------------------------------
# 8. Protect Employee Endpoints
# ---------------------------------------------------------

def get_current_employee(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from models import EmployeeProfile

    if (
        user.role != "employee"
        or user.organization_id is None
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Employee access required",
        )

    organization = db.get(
        Organization,
        user.organization_id,
    )

    if (
        organization is None
        or organization.status != "active"
        or organization.organization_type != "office"
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization is not active or is not an office",
        )

    profile = db.scalar(
        select(EmployeeProfile).where(
            EmployeeProfile.user_id == user.id,
            EmployeeProfile.organization_id == organization.id,
        )
    )

    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Employee profile not found",
        )

    return user


# ---------------------------------------------------------
# 9. Validate Resident Organization, Profile, and Flat
# ---------------------------------------------------------

def _validate_resident_context(
    db: Session,
    user: User,
):
    from models import ResidentProfile, Flat

    organization = db.get(
        Organization,
        user.organization_id,
    )

    if (
        organization is None
        or organization.status != "active"
        or organization.organization_type != "apartment"
    ):
        return None, "Organization is not active or is not an apartment"

    profile = db.scalar(
        select(ResidentProfile).where(
            ResidentProfile.user_id == user.id,
            ResidentProfile.organization_id == organization.id,
        )
    )

    if profile is None:
        return None, "Resident profile not found"

    flat = db.scalar(
        select(Flat).where(
            Flat.id == profile.flat_id,
            Flat.organization_id == organization.id,
            Flat.is_active.is_(True),
        )
    )

    if flat is None:
        return None, "Assigned flat is not active"

    return (organization, profile, flat), None


# ---------------------------------------------------------
# 10. Authenticate Resident
# ---------------------------------------------------------

def authenticate_resident(
    db: Session,
    email: str,
    password: str,
):
    user = db.scalar(
        select(User).where(
            User.email == email.strip().lower(),
            User.role == "resident",
            User.is_active.is_(True),
            User.organization_id.is_not(None),
        )
    )

    if user is None:
        return None

    if not verify_password(password, user.password_hash):
        return None

    context, _ = _validate_resident_context(db, user)
    if context is None:
        return None

    return user


# ---------------------------------------------------------
# 11. Protect Resident Endpoints
# ---------------------------------------------------------

def get_current_resident(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if (
        user.role != "resident"
        or user.organization_id is None
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Resident access required",
        )

    context, error_detail = _validate_resident_context(db, user)
    if context is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=error_detail,
        )

    return user


# ---------------------------------------------------------
# 12. Validate Security Guard Organization and Profile
# ---------------------------------------------------------

def _validate_security_guard_context(
    db: Session,
    user: User,
):
    from models import SecurityGuardProfile

    organization = db.get(
        Organization,
        user.organization_id,
    )

    if (
        organization is None
        or organization.status != "active"
    ):
        return None, "Organization is not active"

    profile = db.scalar(
        select(SecurityGuardProfile).where(
            SecurityGuardProfile.user_id == user.id,
            SecurityGuardProfile.organization_id == organization.id,
        )
    )

    if profile is None:
        return None, "Security guard profile not found"

    return (organization, profile), None


# ---------------------------------------------------------
# 13. Authenticate Security Guard
# ---------------------------------------------------------

def authenticate_security_guard(
    db: Session,
    email: str,
    password: str,
):
    user = db.scalar(
        select(User).where(
            User.email == email.strip().lower(),
            User.role == "security_guard",
            User.is_active.is_(True),
            User.organization_id.is_not(None),
        )
    )

    if user is None:
        return None

    if not verify_password(password, user.password_hash):
        return None

    context, _ = _validate_security_guard_context(db, user)
    if context is None:
        return None

    return user


# ---------------------------------------------------------
# 14. Protect Security Guard Endpoints
# ---------------------------------------------------------

def get_current_security_guard(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if (
        user.role != "security_guard"
        or user.organization_id is None
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Security Guard access required",
        )

    context, error_detail = _validate_security_guard_context(db, user)
    if context is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=error_detail,
        )

    return user


# ---------------------------------------------------------
# 15. Protect Pass Holder Endpoints (Employee or Resident)
# ---------------------------------------------------------

def get_current_pass_holder(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role == "employee":
        return get_current_employee(user=user, db=db)

    if user.role == "resident":
        return get_current_resident(user=user, db=db)

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Employee or Resident access required",
    )


# ---------------------------------------------------------
# 16. Protect Guard or Organization Admin Endpoints
# ---------------------------------------------------------

def get_current_guard_or_admin(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role == "security_guard":
        return get_current_security_guard(user=user, db=db)

    if user.role == "org_admin":
        return get_current_organization_admin(user=user, db=db)

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Security Guard or Organization Admin access required",
    )


# ---------------------------------------------------------
# 17. Protect Host (Employee/Resident) or Org Admin Endpoints
# ---------------------------------------------------------

def get_current_host_or_admin(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role == "employee":
        return get_current_employee(user=user, db=db)

    if user.role == "resident":
        return get_current_resident(user=user, db=db)

    if user.role == "org_admin":
        return get_current_organization_admin(user=user, db=db)

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Host or Organization Admin access required",
    )


# ---------------------------------------------------------
# 18. Protect Any Active Organization Member Endpoint
# ---------------------------------------------------------

def get_current_org_member(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role == "employee":
        return get_current_employee(user=user, db=db)

    if user.role == "resident":
        return get_current_resident(user=user, db=db)

    if user.role == "security_guard":
        return get_current_security_guard(user=user, db=db)

    if user.role == "org_admin":
        return get_current_organization_admin(user=user, db=db)

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Organization member access required",
    )
