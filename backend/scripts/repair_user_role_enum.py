from sqlalchemy import text

from app.database import SessionLocal


def main() -> None:
    db = SessionLocal()

    try:
        db.execute(text("DELETE FROM users WHERE role = 'admin'"))
        db.execute(
            text(
                "ALTER TABLE users "
                "MODIFY COLUMN role ENUM('buyer', 'seller') "
                "NOT NULL DEFAULT 'buyer'"
            )
        )
        db.commit()
        print("users.role repaired to ENUM('buyer', 'seller').")
        print("Any database admin user was removed.")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
