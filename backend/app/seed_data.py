# backend/app/seed_data.py
from __future__ import annotations
import os
from .db import Base, engine, SessionLocal
from .models import Video

POSTER = "http://127.0.0.1:8010/media/images/demon-slayer.jpg"
BACKDROP = "http://127.0.0.1:8010/media/images/demon-slayer.jpg"

def run() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        video_path = "media/movies/demon_slayer_s1e01.mp4"
        hover_preview = "media/movies/demon_slayer_s1e01_preview.mp4"

        if not os.path.exists(video_path):
            print(f"⚠️  File not found: {video_path}. Put your MP4 there and re-run.")
            return

        v = db.query(Video).filter(Video.video_path == video_path).first()
        if not v:
            v = Video(
                title="Demon Slayer S1E01",
                type="tv",
                year=2019,
                duration=24,
                overview="Episode 1 imported from local media.",
                categories="Anime, Action",
                poster_url=POSTER,
                backdrop_url=BACKDROP,
                trailer_youtube_id=None,                        # NO YouTube
                hover_preview_url=hover_preview if os.path.exists(hover_preview) else None,
                video_path=video_path,
                trending_score=97,
            )
            db.add(v)
        else:
            # update lightweight fields if you re-run
            v.title = "Demon Slayer S1E01"
            v.type = "tv"
            v.categories = "Anime, Action"
            v.poster_url = POSTER
            v.backdrop_url = BACKDROP
            v.trailer_youtube_id = None
            v.hover_preview_url = hover_preview if os.path.exists(hover_preview) else None
            v.trending_score = 97

        db.commit()
        print("✅ Seeded/updated:", video_path)
        if os.path.exists(hover_preview):
            print("   preview:", hover_preview)
        else:
            print("   (no preview file found)")
    finally:
        db.close()

if __name__ == "__main__":
    run()
