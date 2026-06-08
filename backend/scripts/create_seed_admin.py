from __future__ import annotations

import os
import sys
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@unineeds.com")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "Password123")
ADMIN_FULL_NAME = os.getenv("ADMIN_FULL_NAME", "UniNeeds Admin")


def get_hash_password_function():
    candidates = [
        ("app.core.security", "get_password_hash"),
        ("app.core.security", "hash_password"),
        ("app.utils.security", "get_password_hash"),
        ("app.utils.security", "hash_password"),
        ("app.auth.security", "get_password_hash"),
        ("app.auth.security", "hash_password"),
    ]

    for module_name, function_name in candidates:
        try:
            module = __import__(module_name, fromlist=[function_name])
            function = getattr(module, function_name, None)
            if function:
                return function
        except Exception:
            continue

    try:
        from passlib.context import CryptContext

        pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
        return pwd_context.hash
    except Exception:
        pass

    try:
        import bcrypt

        def hash_with_bcrypt(password: str) -> str:
            return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

        return hash_with_bcrypt
    except Exception as exc:
        raise RuntimeError(
            "No password hashing function found. Install requirements first, then retry."
        ) from exc


def set_if_exists(instance, field_name: str, value):
    if hasattr(instance, field_name):
        setattr(instance, field_name, value)


def main():
    from app.database import SessionLocal
    from app.models import User

    hash_password = get_hash_password_function()

    db = SessionLocal()
    try:
      existing_admin = db.query(User).filter(User.email == ADMIN_EMAIL).first()
      if existing_admin:
          set_if_exists(existing_admin, "role", "admin")
          set_if_exists(existing_admin, "full_name", ADMIN_FULL_NAME)
          set_if_exists(existing_admin, "name", ADMIN_FULL_NAME)
          set_if_exists(existing_admin, "is_active", True)
          set_if_exists(existing_admin, "is_verified", True)
          db.commit()
          print(f"Admin user already exists and was updated: {ADMIN_EMAIL}")
          return

      admin = User()
      set_if_exists(admin, "email", ADMIN_EMAIL)
      set_if_exists(admin, "role", "admin")
      set_if_exists(admin, "full_name", ADMIN_FULL_NAME)
      set_if_exists(admin, "name", ADMIN_FULL_NAME)
      set_if_exists(admin, "phone", "0000000000")
      set_if_exists(admin, "address", "UniNeeds Admin Office")
      set_if_exists(admin, "is_active", True)
      set_if_exists(admin, "is_verified", True)

      hashed_password = hash_password(ADMIN_PASSWORD)
      if hasattr(admin, "password_hash"):
          admin.password_hash = hashed_password
      elif hasattr(admin, "hashed_password"):
          admin.hashed_password = hashed_password
      elif hasattr(admin, "password"):
          admin.password = hashed_password
      else:
          raise RuntimeError("User model has no password field.")

      db.add(admin)
      db.commit()
      print(f"Admin user created: {ADMIN_EMAIL}")
      print(f"Password: {ADMIN_PASSWORD}")
    finally:
      db.close()


if __name__ == "__main__":
    main()
