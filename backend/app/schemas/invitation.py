from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, field_validator
from app.core.email_validator import validate_legitimate_email

class InvitationCreate(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def check_email_domain(cls, v: str) -> str:
        is_valid, err = validate_legitimate_email(v)
        if not is_valid:
            raise ValueError(err)
        return v.lower().strip()

class InvitationResponse(BaseModel):
    id: int
    group_id: int
    group_name: str
    group_description: str | None = None
    inviter_user_id: int
    inviter_name: str
    invited_user_id: int
    invited_user_name: str
    invited_user_email: str
    status: str
    created_at: datetime
    responded_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
