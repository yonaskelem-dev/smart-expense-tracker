from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.chat_service import respond_to_message


router = APIRouter()


@router.post("", response_model=ChatResponse)
def send_chat_message(
    data: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    reply = respond_to_message(db, current_user, data.message)
    return ChatResponse(reply=reply)
