# NEXORA AI — 24/7 All-in-One Cloud Container (Next.js + Python yt-dlp + edge-tts + FFmpeg)
# Deploy free on Render.com, Railway, Koyeb, or HuggingFace Spaces so your public URL works 24/7 even when your laptop is OFF!
FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pip ffmpeg ca-certificates \
    && pip3 install --no-cache-dir --break-system-packages yt-dlp edge-tts \
    && ln -sf /usr/bin/python3 /usr/bin/python \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --legacy-peer-deps

COPY frontend/ ./
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npx", "next", "start", "-H", "0.0.0.0", "-p", "3000"]
