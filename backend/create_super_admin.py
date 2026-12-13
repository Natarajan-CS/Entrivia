
import os
import sys
import hmac
from getpass import getpass

from dotenv import load_dotenv
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from database import SessionLocal
from models import Organization, User
from security import hash_password, verify_password


load_dotenv()


DEMO_ADMIN_EMAIL = "admin-demo@example.com"
DEMO_ORGANIZATION_ID = (
    "81a3038a-79a3-4727-b64f-998478fce0d3"
)


# --------------------------------------------------
# 1. CREATE SUPER ADMIN
# --------------------------------------------------

def create_super_admin():
    print("\n=== Entrivia Super Admin Setup ===\n")

    if os.getenv("ALLOW_SUPER_ADMIN_BOOTSTRAP") != "true":
        print(
            "Bootstrap disabled. Set "
            "ALLOW_SUPER_ADMIN_BOOTSTRAP=true temporarily."
        )
        return

    with SessionLocal() as db:
        existing_admin = db.scalar(
            select(User.id)
            .where(User.role == "super_admin")
            .limit(1)
        )

        if existing_admin:
            print("A Super Admin already exists.")
            return

        name = input("Super Admin Full Name: ").strip()
        email = input("Super Admin Email: ").strip().lower()

        if not name or not email or "@" not in email:
            print("Please enter a valid name and email.")
            return

        password = getpass("Password: ")
        confirm = getpass("Confirm Password: ")

        if password != confirm:
            print("Passwords do not match.")
            return

        if not 12 <= len(password) <= 128:
            print("Password must be 12 to 128 characters.")
            return

        if db.scalar(select(User.id).where(User.email == email)):
            print("Email already registered.")
            return

        try:
            admin = User(
                organization_id=None,
                full_name=name,
                email=email,
                password_hash=hash_password(password),
                role="super_admin",
                is_active=True,
            )

            db.add(admin)
            db.commit()

            print("\nSuper Admin created successfully!")
            print(f"Name: {name}")
            print(f"Email: {email}")

        except IntegrityError:
            db.rollback()
            print("Account creation failed due to a conflict.")


# --------------------------------------------------
# 2. UPDATE SUPER ADMIN
# --------------------------------------------------

def update_super_admin():
    print("\n=== Entrivia Super Admin Update ===\n")

    with SessionLocal() as db:
        admins = db.scalars(
            select(User).where(
                User.role == "super_admin",
                User.organization_id.is_(None),
                User.is_active.is_(True),
            )
        ).all()

        if len(admins) != 1:
            print("Expected exactly one active Super Admin.")
            print("No changes made.")
            return

        admin = admins[0]

        print(f"Current Email: {admin.email}")

        current_password = getpass(
            "Enter Current Password: "
        )

        if not verify_password(
            current_password,
            admin.password_hash
        ):
            print("Incorrect current password.")
            return

        new_email = input(
            "Enter New Email: "
        ).strip().lower()

        if not new_email or "@" not in new_email:
            print("Please enter a valid email.")
            return

        existing_user = db.scalar(
            select(User.id).where(
                User.email == new_email,
                User.id != admin.id,
            )
        )

        if existing_user:
            print("Email already registered.")
            return

        new_password = getpass("Enter New Password: ")
        confirm = getpass("Confirm New Password: ")

        if new_password != confirm:
            print("Passwords do not match.")
            return

        if not 12 <= len(new_password) <= 128:
            print("Password must be 12 to 128 characters.")
            return

        if verify_password(
            new_password,
            admin.password_hash
        ):
            print("New password must be different.")
            return

        try:
            admin.email = new_email
            admin.password_hash = hash_password(new_password)

            db.commit()

            print("\nSuper Admin updated successfully!")
            print(f"New Email: {new_email}")
            print("Password updated securely.")
            print("Role: super_admin")

        except IntegrityError:
            db.rollback()
            print("Email conflict. No changes saved.")

        except Exception:
            db.rollback()
            print("Update failed.")
            raise


# --------------------------------------------------
# 3. RESET DEMO ORGANIZATION ADMIN PASSWORD
# --------------------------------------------------

def reset_org_admin_password():
    print("\n=== Entrivia Demo Admin Password Reset ===\n")

    if os.getenv("ALLOW_ORG_ADMIN_PASSWORD_RESET") != "true":
        print(
            "Password reset disabled.\n"
            "Temporarily set "
            "ALLOW_ORG_ADMIN_PASSWORD_RESET=true "
            "to enable this operation."
        )
        return

    with SessionLocal() as db:
        admins = db.scalars(
            select(User).where(
                User.email == DEMO_ADMIN_EMAIL,
                User.role == "org_admin",
                User.is_active.is_(True),
            )
        ).all()

        if len(admins) != 1:
            print("Expected exactly one active Demo Admin.")
            print("No changes made.")
            return

        admin = admins[0]

        organization = db.get(
            Organization,
            admin.organization_id
        )

        if (
            organization is None
            or str(organization.id) != DEMO_ORGANIZATION_ID
            or organization.name != "Entrivia Demo Office"
            or organization.status != "active"
        ):
            print("Organization verification failed.")
            print("No changes made.")
            return

        print(f"Admin Name: {admin.full_name}")
        print(f"Admin Email: {admin.email}")
        print(f"Organization: {organization.name}")
        print(f"Organization Status: {organization.status}")

        print(
            "\nThis operation changes only the "
            "Demo Admin password."
        )

        confirmation = input(
            "\nType RESET to continue: "
        ).strip()

        if confirmation != "RESET":
            print("Password reset cancelled.")
            return

        new_password = getpass(
            "\nEnter New Demo Admin Password: "
        )

        confirm_password = getpass(
            "Confirm New Demo Admin Password: "
        )

        if not hmac.compare_digest(
            new_password,
            confirm_password
        ):
            print("Passwords do not match.")
            return

        if not 12 <= len(new_password) <= 128:
            print("Password must be 12 to 128 characters.")
            return

        if verify_password(
            new_password,
            admin.password_hash
        ):
            print(
                "New password must be different "
                "from the existing password."
            )
            return

        try:
            admin.password_hash = hash_password(new_password)

            db.commit()

            print("\nDemo Admin password reset successful!")
            print(f"Email: {admin.email}")
            print(f"Organization: {organization.name}")
            print("Role: org_admin")
            print("No other accounts were modified.")

        except Exception:
            db.rollback()
            print("Password reset failed. No changes saved.")
            raise


# --------------------------------------------------
# MAIN
# --------------------------------------------------

def main():
    if len(sys.argv) != 2:
        print(
            "Usage: python create_super_admin.py "
            "[create|update|reset-org-admin]"
        )
        return

    command = sys.argv[1].lower()

    if command == "create":
        create_super_admin()

    elif command == "update":
        update_super_admin()

    elif command == "reset-org-admin":
        reset_org_admin_password()

    else:
        print(
            "Invalid command. Use create, update, "
            "or reset-org-admin."
        )


if __name__ == "__main__":
    main()
