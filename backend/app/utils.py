import os, subprocess, uuid
from typing import Tuple, List, Dict
from fastapi import Request, HTTPException, status
from fastapi.responses import StreamingResponse
from pathlib import Path

CHUNK_SIZE = 1024 * 1024  # 1 MB
FFMPEG_BIN = "ffmpeg"     # set absolute path if ffmpeg not on PATH
MEDIA_ROOT = Path("media")
SUBS_ROOT = MEDIA_ROOT / "subtitles"

def parse_range(range_header: str, file_size: int) -> Tuple[int, int]:
    units, _, rng = range_header.partition("=")
    if units.strip() != "bytes":
        raise HTTPException(status_code=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE)
    start_s, _, end_s = rng.partition("-")
    start = int(start_s) if start_s else 0
    end = int(end_s) if end_s else file_size - 1
    if start > end or start >= file_size:
        raise HTTPException(status_code=416, detail="Invalid range")
    return start, min(end, file_size - 1)

def stream_file(path: str, start: int, end: int):
    with open(path, "rb") as f:
        f.seek(start)
        remaining = end - start + 1
        while remaining > 0:
            data = f.read(min(CHUNK_SIZE, remaining))
            if not data:
                break
            remaining -= len(data)
            yield data

def ranged_response(path: str, request: Request) -> StreamingResponse:
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="File not found")
    size = os.path.getsize(path)
    rh = request.headers.get("range")
    if rh:
        start, end = parse_range(rh, size)
        resp = StreamingResponse(stream_file(path, start, end), media_type="video/mp4", status_code=206)
        resp.headers.update({
            "Content-Range": f"bytes {start}-{end}/{size}",
            "Accept-Ranges": "bytes",
            "Content-Length": str(end - start + 1),
        })
        return resp
    return StreamingResponse(stream_file(path, 0, size - 1), media_type="video/mp4")

# ----- AI Subtitles helpers -----
def ensure_dirs():
    (MEDIA_ROOT / "subtitles").mkdir(parents=True, exist_ok=True)
    (MEDIA_ROOT / "previews").mkdir(parents=True, exist_ok=True)
    (MEDIA_ROOT / "movies").mkdir(parents=True, exist_ok=True)
    (MEDIA_ROOT / "shows").mkdir(parents=True, exist_ok=True)

def extract_audio_to_wav(video_path: str) -> str:
    ensure_dirs()
    wav_path = os.path.join("media/audio", f"{uuid.uuid4().hex}.wav")
    cmd = [FFMPEG_BIN, "-y", "-i", video_path, "-ac", "1", "-ar", "16000", "-vn", wav_path]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg failed: {proc.stderr.decode('utf-8', 'ignore')}")
    return wav_path

def subtitle_file(video_id: int, lang: str, ext: str = "vtt") -> str:
    """
    Preferred write location: media/subtitles/<id>/<lang>.vtt
    """
    d = SUBS_ROOT / str(video_id)
    d.mkdir(parents=True, exist_ok=True)
    return str(d / f"{lang.lower()}.{ext.lower()}")

def list_subtitles(video_id: int):
    """
    Return tracks from both the new nested layout and the legacy flat layout.

    New:  media/subtitles/<id>/<lang>.vtt  -> /assets/subtitles/<id>/<lang>.vtt
    Old:  media/subtitles/<id>.<lang>.vtt  -> /assets/subtitles/<id>.<lang>.vtt
    """
    tracks = []

    # New nested layout first
    nested = SUBS_ROOT / str(video_id)
    if nested.exists():
        for p in sorted(nested.glob("*.vtt")):
            lang = p.stem.lower()  # e.g. "en"
            tracks.append({
                "lang": lang,
                "label": "English" if lang == "en" else lang.upper(),
                "url": f"/assets/subtitles/{video_id}/{p.name}",
            })

    # Legacy flat files: <id>.<lang>.vtt (e.g. 1.en.vtt)
    for p in sorted(SUBS_ROOT.glob(f"{video_id}.*.vtt")):
        stem = p.stem  # e.g. "1.en"
        parts = stem.split(".", 1)
        if len(parts) == 2:
            lang = parts[1].lower()
            if not any(t["lang"] == lang for t in tracks):  # avoid duplicates
                tracks.append({
                    "lang": lang,
                    "label": "English" if lang == "en" else lang.upper(),
                    "url": f"/assets/subtitles/{p.name}",
                })

    # Prefer English at the top
    tracks.sort(key=lambda t: 0 if t["lang"] == "en" else 1)
    return tracks