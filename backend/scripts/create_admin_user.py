"""
Frontend-only admin note for the current MVP.

Do not create an admin row in the users table yet because the backend auth/model
currently supports only buyer and seller roles. Admin approval is handled by the
frontend demo account:

email: admin@unineeds.com
password: Password123

When backend admin support is added properly, replace this script with a real
admin seed plus model/schema/migration updates.
"""


def main() -> None:
    print("No database changes were made.")
    print("Use frontend admin login instead:")
    print("email: admin@unineeds.com")
    print("password: Password123")


if __name__ == "__main__":
    main()
