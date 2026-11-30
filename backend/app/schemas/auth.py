from pydantic import BaseModel, EmailStr, Field, field_validator
from app.core.email_validator import validate_legitimate_email

class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)

    @field_validator("email")
    @classmethod
    def check_email_domain(cls, v: str) -> str:
        is_valid, err = validate_legitimate_email(v)
        if not is_valid:
            raise ValueError(err)
        return v.lower().strip()
    
class UserLogin(BaseModel):
    email: EmailStr
    password: str

    @field_validator("email")
    @classmethod
    def check_email_domain(cls, v: str) -> str:
        is_valid, err = validate_legitimate_email(v)
        if not is_valid:
            raise ValueError(err)
        return v.lower().strip()
