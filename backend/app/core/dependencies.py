from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings
from app.core.database import get_db
from app.models import User
from app.utils.exceptions import forbidden, unauthorized


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise unauthorized("Bearer token is required")

    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        user_id = payload.get("sub")
    except JWTError:
        raise unauthorized("Invalid or expired token")

    if not user_id:
        raise unauthorized("Invalid token payload")

    try:
        parsed_user_id = int(user_id)
    except (TypeError, ValueError):
        raise unauthorized("Invalid token payload")

    user = db.scalar(select(User).where(User.id == parsed_user_id))
    if not user:
        raise unauthorized("User not found")

    if not user.is_active:
        raise forbidden("User account is inactive", "USER_INACTIVE")

    return user


def require_buyer(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "buyer":
        raise forbidden("Buyer access required", "FORBIDDEN_BUYER_ONLY")
    return current_user


def require_seller(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "seller":
        raise forbidden("Seller access required", "FORBIDDEN_SELLER_ONLY")
    return current_user
