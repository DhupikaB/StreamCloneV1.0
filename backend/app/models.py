from sqlalchemy import Column, Integer, String, Boolean, Text, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from .db import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)

class Video(Base):
    __tablename__ = "videos"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), index=True, nullable=False)
    type = Column(String(10), nullable=False)  # "movie" | "tv"
    year = Column(Integer)
    duration = Column(Integer)                 # minutes
    overview = Column(Text)
    categories = Column(String(255))           # comma-separated
    poster_url = Column(String(500))
    backdrop_url = Column(String(500))
    trailer_youtube_id = Column(String(64))
    hover_preview_url = Column(String(500))    # optional small preview mp4
    video_path = Column(String(500))           # local file path for mp4
    trending_score = Column(Integer, default=0)

class Comment(Base):
    __tablename__ = "comments"
    id = Column(Integer, primary_key=True)
    video_id = Column(Integer, ForeignKey("videos.id"), index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    body = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")
    video = relationship("Video")

class WatchLater(Base):
    __tablename__ = "watch_later"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    video_id = Column(Integer, ForeignKey("videos.id"), index=True, nullable=False)
    UniqueConstraint('user_id', 'video_id', name='uix_user_video')
