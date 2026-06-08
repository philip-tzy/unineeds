from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


UserRole = Literal["buyer", "seller"]


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: UserRole
    full_name: str = Field(min_length=1, max_length=150)
    phone: str | None = Field(default=None, max_length=30)
    address: str | None = None
    store_name: str | None = Field(default=None, max_length=150)
    store_description: str | None = None
    payment_instructions: str | None = None

    @model_validator(mode="after")
    def validate_seller_fields(self) -> "RegisterRequest":
        if self.role == "seller" and not self.store_name:
            raise ValueError("store_name wajib diisi untuk registrasi seller")
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class AuthUserResponse(BaseModel):
    id: int
    email: EmailStr
    role: UserRole

    model_config = ConfigDict(from_attributes=True)


class TokenData(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: AuthUserResponse


class RegisterData(BaseModel):
    user: AuthUserResponse


class RegisterResponse(BaseModel):
    success: bool = True
    message: str
    data: RegisterData


class LoginResponse(BaseModel):
    success: bool = True
    message: str
    data: TokenData

