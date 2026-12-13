
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from models import (
    Organization,
    OrganizationAdmin,
    OrganizationApproval,
    User,
)


class OrganizationNotFoundError(Exception):
    pass


class InvalidOrganizationStatusError(Exception):
    pass


class PrimaryAdminNotFoundError(Exception):
    pass


def list_pending_organizations(db: Session):
    stmt = (
        select(Organization, User)
        .join(
            OrganizationAdmin,
            OrganizationAdmin.organization_id == Organization.id,
        )
        .join(
            User,
            User.id == OrganizationAdmin.user_id,
        )
        .where(
            Organization.status == "pending",
            OrganizationAdmin.is_primary.is_(True),
        )
        .order_by(Organization.created_at.asc())
    )

    return db.execute(stmt).all()


def decide_organization(
    db: Session,
    organization_id: UUID,
    super_admin_id: UUID,
    decision: str,
    remarks: str | None = None,
):
    if decision not in ("approved", "rejected"):
        raise ValueError("Invalid decision")

    try:
        # Lock the organization row to prevent concurrent decisions.
        organization = db.scalar(
            select(Organization)
            .where(Organization.id == organization_id)
            .with_for_update()
        )

        if organization is None:
            raise OrganizationNotFoundError()

        if organization.status != "pending":
            raise InvalidOrganizationStatusError()

        primary_admin = db.scalar(
            select(User)
            .join(
                OrganizationAdmin,
                OrganizationAdmin.user_id == User.id,
            )
            .where(
                OrganizationAdmin.organization_id
                == organization.id,
                OrganizationAdmin.is_primary.is_(True),
                User.organization_id == organization.id,
                User.role == "org_admin",
            )
        )

        if primary_admin is None:
            raise PrimaryAdminNotFoundError()

        if decision == "approved":
            organization.status = "active"
            primary_admin.is_active = True
        else:
            organization.status = "rejected"
            primary_admin.is_active = False

        approval = OrganizationApproval(
            organization_id=organization.id,
            reviewed_by=super_admin_id,
            decision=decision,
            remarks=remarks,
        )

        db.add(approval)
        db.commit()
        db.refresh(organization)

        return organization

    except Exception:
        db.rollback()
        raise
