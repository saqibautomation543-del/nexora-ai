# NEXORA AI V3.0 — Bug Fix Report

## 1. Image Resizer Repair
- **Original Problem:** V1 Image Resizer lacked drag-and-drop, Fit/Fill/Stretch geometry, live resized preview, dimension/memory guards, and leaked object URLs.
- **Root Cause:** Direct ad-hoc Canvas call without `createImageBitmap`, geometry calculator, or blob preview state.
- **Fix Implemented:** Created dedicated `src/studios/image-studio/processing-engine/imageEngine.ts` + unified `ImageStudioWorkspace.tsx` with `createImageBitmap`, Fit/Fill/Stretch math, aspect lock, percentage presets, PNG/JPG/WebP export, and batch ZIP.
- **Verification:** Passed 6/6 automated unit tests (`tests/imageEngine.test.mjs`) and live browser 1600×900 resize tests (`800×450`, `1080×1080` Fit, `1080×1920` Fill).

## 2. Video Fetching & Downloading Repair
- **Original Problem:** Public TikTok/Instagram/YouTube URLs failed to fetch or crashed on download when video titles contained emojis, Urdu/Hindi characters, or non-MP4 streams.
- **Root Cause:** Browser CORS blocked third-party metadata; `NextResponse` threw `TypeError: ByteString` on non-ASCII `Content-Disposition` filenames; strict format filter rejected non-MP4 source streams.
- **Fix Implemented:** Built SSRF-protected server API routes (`/api/video/info` and `/api/video/download`) using local `yt-dlp` + `ffmpeg`, ASCII-safe + RFC 5987 UTF-8 `Content-Disposition` headers, and universal `bv*+ba/b` + `--merge-output-format mp4` selectors.
- **Verification:** Verified live title extraction (`Me at the zoo`) and playable MP4 download (`475,989 bytes`) with an emoji + Urdu title over LAN IP.

## 3. Team Avatar 404s & Modest Female Avatars
- **Original Problem:** Missing portrait URLs caused HTTP 404s; dynamic Tailwind gradient classes rendered low contrast.
- **Fix Implemented:** Cropped and integrated Saqib Khan's portrait (`/team/saqib-khan.jpg`), generated two distinct respectful modest black-burqa editorial avatars (`/team/member-03-avatar.jpg`, `/team/member-04-avatar.jpg`), and updated all 4 cards in exact founder-first order.
