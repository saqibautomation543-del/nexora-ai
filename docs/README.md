# NEXORA AI — Create. Automate. Grow.

**Academic Project Title:** Nexora AI — An Integrated AI-Assisted Digital Productivity and Workflow Automation Platform  
**Institution:** Emerson University Multan, Pakistan  
**Project Lead:** Saqib Khan (CEO, AI Automation Builder & AI Tool Provider)  
**Project Manager:** Muhammad Abdullah (Manager & Frontend UI/UX Lead)  

---

## Overview

Nexora AI is a privacy-first, zero-cost digital productivity ecosystem featuring **40+ directly runnable browser-native tools**, custom Gemini AI integrations, a verified Official AI Tools Directory, a rule-based Nexora Assistant, a local User Workspace, and an optional Python FastAPI local companion backend.

## Quick Start (Frontend — Public Web Mode)

```powershell
cd nexora-ai/frontend
npm.cmd install
npm.cmd run dev
```

Open **http://localhost:3000** in your browser.

## Optional Local Companion Backend (Mode B)

```powershell
cd nexora-ai/backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## Adding Saqib Khan's & Team Photos

Place portraits inside `frontend/public/team-members/`:
- `saqib-khan.jpg`
- `muhammad-abdullah.jpg`

And update names/roles anytime in `frontend/src/config/team.config.ts`.

## Custom External AI Links

Configured in `frontend/src/config/integrations.config.ts`:
- Custom Gemini Image Generator (connected)
- Custom Gemini Voiceover Tool (connected)
- Verified Official AI Tools Directory (30+ platforms)
