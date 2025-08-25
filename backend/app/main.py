# app/main.py
import os
from pathlib import Path
from typing import List, Optional

from fastapi import FastAPI, Depends, HTTPException, Request, BackgroundTasks, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from faster_whisper import WhisperModel

from .db import Base, engine, get_db
from .models import User, Video, Comment, WatchLater
from .schemas import UserCreate, UserOut, Token, VideoOut, CommentIn, CommentOut
from .auth import hash_password, verify_password, create_access_token, get_current_user
from .utils import (
    ranged_response,
    extract_audio_to_wav,
    subtitle_file,
    list_subtitles,
    ensure_dirs,
)

# ---------- DB ----------
Base.metadata.create_all(bind=engine)

# ---------- App ----------
app = FastAPI(title="CineWave API")

@app.get("/healthz")
def healthz():
    return {"ok": True}

# ---------- CORS (dev wide-open) ----------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],        # tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- Static mounts ----------
ensure_dirs()
app.mount("/assets/subtitles", StaticFiles(directory="media/subtitles"), name="subtitles")

MEDIA_DIR = Path(__file__).resolve().parents[1] / "media"
app.mount("/media", StaticFiles(directory=str(MEDIA_DIR)), name="media")

# ---------- Helpers ----------
def to_out(v: Video) -> VideoOut:
    return VideoOut(
        id=v.id,
        title=v.title,
        type=v.type,
        year=v.year,
        duration=v.duration,
        overview=v.overview,
        categories=[c.strip() for c in (v.categories or "").split(",") if c.strip()],
        poster_url=v.poster_url,
        backdrop_url=v.backdrop_url,
        trailer_youtube_id=v.trailer_youtube_id,
        hover_preview_url=v.hover_preview_url,
        video_available=bool(v.video_path and os.path.exists(v.video_path)),
    )

# ---------- Auth ----------
@app.post("/auth/register", response_model=UserOut)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(email=payload.email, hashed_password=hash_password(payload.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@app.post("/auth/login", response_model=Token)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form.username).first()
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}

@app.get("/auth/me", response_model=UserOut)
def auth_me(user: User = Depends(get_current_user)):
    return user

# ---------- Catalog ----------
@app.get("/categories", response_model=List[str])
def get_categories(db: Session = Depends(get_db)):
    cats = set()
    for (row,) in db.query(Video.categories).all():
        if row:
            for c in row.split(","):
                c = c.strip()
                if c:
                    cats.add(c)
    return sorted(cats)

@app.get("/content/trending", response_model=List[VideoOut])
def trending(db: Session = Depends(get_db)):
    items = db.query(Video).order_by(Video.trending_score.desc()).limit(20).all()
    return [to_out(v) for v in items]

@app.get("/content/search", response_model=List[VideoOut])
def search(
    q: Optional[str] = "",
    type: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
):
    qry = db.query(Video)
    if q:
        like = f"%{q}%"
        qry = qry.filter(Video.title.ilike(like))
    if type:
        qry = qry.filter(Video.type == type)
    if category:
        qry = qry.filter(Video.categories.ilike(f"%{category}%"))
    items = qry.order_by(Video.title.asc()).limit(60).all()
    return [to_out(v) for v in items]

@app.get("/content/{video_id}", response_model=VideoOut)
def get_title(video_id: int, db: Session = Depends(get_db)):
    v = db.query(Video).filter(Video.id == video_id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Not found")
    return to_out(v)

# ---------- Comments ----------
@app.get("/content/{video_id}/comments", response_model=List[CommentOut])
def list_comments(video_id: int, db: Session = Depends(get_db)):
    rows = (
        db.query(Comment)
        .filter(Comment.video_id == video_id)
        .order_by(Comment.created_at.desc())
        .limit(100)
        .all()
    )
    return [
        CommentOut(id=r.id, user_email=r.user.email, body=r.body, created_at=r.created_at)
        for r in rows
    ]

@app.post("/content/{video_id}/comments", response_model=CommentOut)
def add_comment(
    video_id: int,
    payload: CommentIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not db.query(Video).filter(Video.id == video_id).first():
        raise HTTPException(status_code=404, detail="Video not found")
    c = Comment(video_id=video_id, user_id=user.id, body=payload.body)
    db.add(c)
    db.commit()
    db.refresh(c)
    return CommentOut(id=c.id, user_email=user.email, body=c.body, created_at=c.created_at)

# ---------- Watch Later ----------
@app.get("/me/watchlater", response_model=List[VideoOut])
def my_watch_later(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ids = [w.video_id for w in db.query(WatchLater).filter(WatchLater.user_id == user.id).all()]
    if not ids:
        return []
    items = db.query(Video).filter(Video.id.in_(ids)).all()
    return [to_out(v) for v in items]

@app.post("/me/watchlater/{video_id}")
def add_watch_later(video_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not db.query(Video).filter(Video.id == video_id).first():
        raise HTTPException(status_code=404, detail="Video not found")
    exists = (
        db.query(WatchLater)
        .filter(WatchLater.user_id == user.id, WatchLater.video_id == video_id)
        .first()
    )
    if not exists:
        db.add(WatchLater(user_id=user.id, video_id=video_id))
        db.commit()
    return {"ok": True}

@app.delete("/me/watchlater/{video_id}")
def remove_watch_later(video_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(WatchLater).filter(WatchLater.user_id == user.id, WatchLater.video_id == video_id).delete()
    db.commit()
    return {"ok": True}

# ---------- Streaming ----------
@app.get("/stream/{video_id}")
def stream(video_id: int, request: Request, db: Session = Depends(get_db)):
    v = db.query(Video).filter(Video.id == video_id).first()
    if not v or not v.video_path:
        raise HTTPException(status_code=404, detail="Video not found")
    return ranged_response(v.video_path, request)

# ---------- AI Subtitles ----------
WHISPER = {"instance": None}

def whisper_model():
    if WHISPER["instance"] is None:
        # models: "tiny", "base", "small", "medium", "large-v3"
        WHISPER["instance"] = WhisperModel("small", device="cpu", compute_type="int8")
    return WHISPER["instance"]

def _format_vtt_ts(t: float) -> str:
    # WebVTT: HH:MM:SS.mmm
    total_ms = int(round(max(t, 0) * 1000))
    h, rem = divmod(total_ms, 3_600_000)
    m, rem = divmod(rem, 60_000)
    s, ms = divmod(rem, 1_000)
    return f"{h:02d}:{m:02d}:{s:02d}.{ms:03d}"

@app.get("/subtitles/{video_id}")
def get_subtitles(video_id: int):
    return {"tracks": list_subtitles(video_id)}

def _gen_subs_job(
    video_id: int,
    lang: str,
    translate: bool,
    language_hint: Optional[str],
    db: Session,
):
    """Background job: extracts audio, runs Whisper, writes WebVTT."""
    v = db.query(Video).filter(Video.id == video_id).first()
    if not v or not v.video_path:
        print(f"[subs] video {video_id} not found or no video_path")
        return

    wav = extract_audio_to_wav(v.video_path)
    try:
        model = whisper_model()

        # If translating and no hint, assume source audio is Japanese (common for your test).
        if translate and not language_hint:
            language_hint = "ja"

        print(f"[subs] transcribe video={video_id} task={'translate' if translate else 'transcribe'} "
              f"lang_hint={language_hint!r}")

        segments, _ = model.transcribe(
            wav,
            task="translate" if translate else "transcribe",
            language=(language_hint or None),  # source language
            vad_filter=True,
            vad_parameters=dict(min_silence_duration_ms=500),
        )

        vtt_path = subtitle_file(video_id, lang, "vtt")
        os.makedirs(os.path.dirname(vtt_path), exist_ok=True)
        with open(vtt_path, "w", encoding="utf-8", newline="\n") as f:
            f.write("WEBVTT\n\n")
            for seg in segments:
                text = (seg.text or "").strip()
                if not text:
                    continue
                start = _format_vtt_ts(seg.start)
                end = _format_vtt_ts(seg.end)
                f.write(f"{start} --> {end}\n{text}\n\n")

        print(f"[subs] wrote {vtt_path}")

    except Exception as e:
        print(f"[subs] ERROR generating subtitles for {video_id}: {e}")
    finally:
        try:
            os.remove(wav)
        except Exception:
            pass

@app.post("/subtitles/{video_id}/generate")
def generate_subtitles(
    video_id: int,
    background_tasks: BackgroundTasks,     # <-- correct injection (do NOT wrap with Depends)
    lang: str = Query(default="en", description="Target subtitle language label in filename"),
    translate: bool = Query(default=False, description="If true, translate to English"),
    language_hint: Optional[str] = Query(default=None, description="Source audio language, e.g. 'ja'"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """
    Start a background job to create VTT at media/subtitles/{video_id}/{lang}.vtt
    - If translate=true: Whisper's translate task outputs English text; we write to {lang}.vtt (usually 'en').
    - language_hint is the SOURCE language (e.g. 'ja' for Japanese). If not provided and translate==true,
      we assume 'ja' for better results with your test files.
    """
    # If already exists, return immediately so UI can load it
    vtt = subtitle_file(video_id, lang, "vtt")
    if os.path.exists(vtt):
        return {"status": "exists", "tracks": list_subtitles(video_id)}

    # sanity checks
    v = db.query(Video).filter(Video.id == video_id).first()
    if not v or not v.video_path or not os.path.exists(v.video_path):
        raise HTTPException(status_code=404, detail="Video not found")

    # Launch background work
    background_tasks.add_task(
        _gen_subs_job,
        video_id=video_id,
        lang=lang,
        translate=translate,
        language_hint=language_hint,
        db=db,
    )
    return {"status": "started"}
