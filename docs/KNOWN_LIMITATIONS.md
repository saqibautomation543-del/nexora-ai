# NEXORA AI — Known Limitations & Honest Engineering Disclosures

1. **External AI Platforms & Custom Gemini Links:** Third-party AI tools (ChatGPT, Google Gemini, Claude, Midjourney, Runway, ElevenLabs, and Saqib's custom shared Gemini Image/Voiceover links) open in a new tab and are governed by their own account, login, and quota policies. Nexora AI does not bypass authentication or fabricate AI outputs.
2. **Public Video Downloading:** Static zero-cost web hosting cannot legally or reliably run unlimited server-side video downloads. Public URL metadata extraction requires running the optional local Python FastAPI + `yt-dlp` companion server (`backend/main.py`). Local MP4/WebM inspection and frame extraction work 100% natively in the browser.
3. **Bulk Email Sending:** Browser-native mode generates individual `.eml` draft files and ZIP archives without requiring paid APIs or storing passwords. Direct SMTP transmission requires authorized user credentials on a local backend and explicit consent confirmation.
4. **PDF Tools:** Browser-side `pdf-lib` and `PDF.js` require unencrypted PDFs. Scanned image-only PDFs require OCR rather than standard text extraction.
5. **Legal & Financial Templates:** Contract, invoice, proposal, and quotation builders provide editable general templates and do not constitute formal legal or accounting advice.
6. **Nexora Assistant:** Operates via a transparent local rule-based intent engine and tool knowledge base rather than a paid remote LLM API.
7. **Static Admin Mode:** On free static hosting (Vercel), `/admin` operates as a local Configuration Studio that exports validated JSON snapshots for repository commits rather than exposing an unauthenticated public database.
