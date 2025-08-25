from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, EmailStr, ConfigDict


class UserOut(BaseModel):
    id: int
    email: EmailStr
    model_config = ConfigDict(from_attributes=True)  # v2 replacement for orm_mode


class UserCreate(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class VideoOut(BaseModel):
    id: int
    title: str
    type: str                     # "movie" | "tv"
    year: Optional[int] = None
    duration: Optional[int] = None
    overview: Optional[str] = None
    categories: List[str] = []
    poster_url: Optional[str] = None
    backdrop_url: Optional[str] = None
    trailer_youtube_id: Optional[str] = None
    hover_preview_url: Optional[str] = None
    video_available: bool = False

    model_config = ConfigDict(from_attributes=True)


class CommentIn(BaseModel):
    body: str


class CommentOut(BaseModel):
    id: int
    user_email: EmailStr
    body: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
