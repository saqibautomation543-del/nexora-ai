# NEXORA AI V3.0 — Video Provider Support & Voiceover Setup

## Video Provider Support (`/creator-studio`)
- **Supported Public Platforms (Local Node + `yt-dlp` + `ffmpeg`):** YouTube, YouTube Shorts, TikTok, Instagram, Instagram Reels, Facebook, Facebook Reels, Vimeo, X/Twitter.
- **Output Formats:** Best Quality MP4, HD 720p MP4, SD 480p MP4, Audio Only MP3.
- **Honest Limitations:** Private, login-walled, or DRM-protected videos are never bypassed. On free static/serverless hosting (Vercel) without `yt-dlp`/`ffmpeg`, local video file upload and browser-native processing remain available.

## Nexora Voice Studio (`/voiceover`)
- **Neural Downloadable Engine:** Uses local Python `edge-tts` + `ffmpeg` via `/api/voiceover/generate` at zero cost and zero API keys.
- **Supported Languages & Voices:** American English (Aria, Guy, Jenny, Christopher), British English (Sonia, Ryan), Pakistani Urdu (Uzma, Asad), Hindi (Swara, Madhur).
- **Formats:** Studio MP3 & Uncompressed WAV (44.1 kHz mono) + Bulk ZIP export (up to 20 scenes).
- **Offline Fallback:** Automatic fallback to Windows `System.Speech` WAV synthesis if offline.
- **Instant Preview:** Browser-native `SpeechSynthesis` with Play / Pause / Resume / Stop.
