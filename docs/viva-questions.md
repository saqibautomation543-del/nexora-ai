# Viva Questions & Model Answers — NEXORA AI

**Q1: How does Nexora AI achieve zero-cost operation without paid APIs?**  
**A:** All native tools execute directly inside the user's browser using open-source JavaScript/WebAssembly libraries (HTML5 Canvas, `pdf-lib`, `PDF.js`, `jsPDF`, `JSZip`, `QRCode`, Web Crypto API, Web Speech API). External AI models are transparently linked via official entry points and owner-supplied custom Gemini workspaces.

**Q2: Why did you choose browser-side processing for PDFs and images?**  
**A:** Two major reasons: (1) **Privacy** — users' private assignments, invoices, and photos never leave their device; and (2) **Scalability & Zero Server Cost** — the user's own browser performs the computation, enabling free static hosting on Vercel.

**Q3: How do you prevent SSRF (Server-Side Request Forgery) in the optional Python backend?**  
**A:** In `backend/main.py`, `validate_public_http_url()` restricts schemes to `http`/`https`, resolves the hostname to an IP address, and rejects any private, loopback (`127.0.0.1`), link-local, multicast, or reserved network ranges before invoking `yt-dlp`.

**Q4: Why does Bulk Email Drafts generate `.eml` files instead of silently sending emails?**  
**A:** Silently sending bulk emails from a public web server causes spam abuse, exposes SMTP credentials, and violates email provider policies. Generating personalized `.eml` drafts in a ZIP allows freelancers to review every message and send safely through their own authorized mail client with zero paid APIs.

**Q5: How is Nexora Assistant implemented?**  
**A:** It uses a deterministic, rule-based intent-matching engine paired with our structured tool registry and workflow definitions. We explicitly disclose this in the UI so users never mistake rule-based recommendations for a remote paid LLM.
