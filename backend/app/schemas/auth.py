from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from decimal import Decimal
from datetime import datetime

class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=100)
    currency_code: str = Field(default="INR", max_length=10)
    safety_buffer: Optional[Decimal] = Field(default=Decimal("0.00"), ge=0)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserProfileUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    currency_code: Optional[str] = Field(None, max_length=10)
    safety_buffer: Optional[Decimal] = Field(None, ge=0)

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    currency_code: str
    safety_buffer: Decimal = Decimal("0.00")
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=100)

class DeleteAccountRequest(BaseModel):
    password: str
