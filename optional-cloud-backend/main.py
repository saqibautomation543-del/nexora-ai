"""
NEXORA AI — Optional Local Processing Companion Backend (Mode B)
Runs locally on the user's computer to support heavier workflows such as:
- Authorized public video metadata inspection (yt-dlp)
- Safe public webpage SEO header inspection (with SSRF protection)

Note: The core Nexora AI web platform works 100% in Public Web Mode without this server.
"""

import ipaddress
import socket
from urllib.parse import urlparse
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(
    title="Nexora AI Local Companion Backend",
    version="1.0.0",
    description="Optional local companion API for Nexora AI Mode B workflows.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class UrlPayload(BaseModel):
    url: str


def validate_public_http_url(raw_url: str) -> str:
    """Validate URL scheme and block private/loopback/link-local IPs (SSRF protection)."""
    parsed = urlparse(raw_url.strip())
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise HTTPException(status_code=400, detail="Only valid public http/https URLs are permitted.")
    try:
        ip = ipaddress.ip_address(socket.gethostbyname(parsed.hostname))
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_reserved:
            raise HTTPException(status_code=403, detail="Access to private or local network addresses is blocked.")
    except socket.gaierror as exc:
        raise HTTPException(status_code=400, detail="Could not resolve hostname.") from exc
    return raw_url.strip()


@app.get("/health")
def health_check():
    return {"status": "online", "mode": "local-companion", "service": "nexora-ai-backend"}


@app.post("/api/video/metadata")
def extract_video_metadata(payload: UrlPayload):
    safe_url = validate_public_http_url(payload.url)
    try:
        import yt_dlp  # type: ignore
    except ImportError as exc:
        raise HTTPException(
            status_code=501,
            detail="yt-dlp is not installed. Run: pip install yt-dlp",
        ) from exc

    opts = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "noplaylist": True,
    }
    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(safe_url, download=False)
            return {
                "title": info.get("title"),
                "uploader": info.get("uploader"),
                "duration_seconds": info.get("duration"),
                "view_count": info.get("view_count"),
                "like_count": info.get("like_count"),
                "comment_count": info.get("comment_count"),
                "upload_date": info.get("upload_date"),
                "thumbnail": info.get("thumbnail"),
                "extractor": info.get("extractor_key"),
            }
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not inspect public video: {str(exc)}") from exc
