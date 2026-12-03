# NEXORA AI — Zero-Cost Deployment Guide

## Mode A — Free Public Web Deployment (Vercel Recommended)

1. Push the `nexora-ai` repository to GitHub.
2. Go to [https://vercel.com](https://vercel.com) and click **Add New Project**.
3. Import your GitHub repository and set **Root Directory** to `frontend`.
4. Framework Preset: **Next.js** (auto-detected).
5. Build Command: `npm run build` · Output Directory: `.next`.
6. Click **Deploy**. No paid API keys or environment secrets are required for Mode A.

## Mode B — Optional Local Python Companion Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```

Then open **Settings** (`/settings`) in Nexora AI and click **Test Connection**.
