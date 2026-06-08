from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import User
from app.schemas.auth import (
    AuthUserResponse,
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    RegisterResponse,
)
from app.services.auth_service import authenticate_user, build_login_data, register_user
from app.utils.response import success_response

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    user = register_user(db, payload)
    return success_response(
        message="Registration successful",
        data={"user": AuthUserResponse.model_validate(user)},
    )


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> dict[str, object]:
    user = authenticate_user(db, payload)
    return success_response(
        message="Login successful",
        data=build_login_data(user),
    )


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)) -> dict[str, object]:
    return success_response(
        message="Current user retrieved successfully",
        data={"user": AuthUserResponse.model_validate(current_user)},
    )
