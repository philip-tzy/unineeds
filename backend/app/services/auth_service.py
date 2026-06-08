from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, get_password_hash, verify_password
from app.models import Seller, User, UserProfile
from app.schemas.auth import AuthUserResponse, LoginRequest, RegisterRequest
from app.utils.exceptions import api_exception


def register_user(db: Session, payload: RegisterRequest) -> User:
    email = payload.email.lower()
    existing_user = db.scalar(select(User).where(User.email == email))

    if existing_user:
        raise api_exception(
            status_code=409,
            message="Email is already registered",
            error_code="EMAIL_ALREADY_REGISTERED",
        )

    user = User(
        email=email,
        password_hash=get_password_hash(payload.password),
        role=payload.role,
    )
    user.profile = UserProfile(
        full_name=payload.full_name,
        phone=payload.phone,
        address=payload.address,
    )

    if payload.role == "seller":
        user.seller = Seller(
            store_name=payload.store_name or "",
            store_description=payload.store_description,
            payment_instructions=payload.payment_instructions,
        )

    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, payload: LoginRequest) -> User:
    user = db.scalar(select(User).where(User.email == payload.email.lower()))

    if not user or not verify_password(payload.password, user.password_hash):
        raise api_exception(
            status_code=401,
            message="Invalid email or password",
            error_code="INVALID_CREDENTIALS",
        )

    if not user.is_active:
        raise api_exception(
            status_code=403,
            message="User account is inactive",
            error_code="USER_INACTIVE",
        )

    return user


def build_login_data(user: User) -> dict[str, object]:
    return {
        "access_token": create_access_token(user.id),
        "token_type": "bearer",
        "user": AuthUserResponse.model_validate(user),
    }

