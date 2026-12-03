# Software Requirements Specification (SRS) — NEXORA AI

## 1. Functional Requirements
- **FR-01 Tool Registry & Search:** Central typed tool registry (`tools.config.ts`) searchable by name, category, file format, and target audience.
- **FR-02 Image Processing Studio:** Local browser compression, resizing, format conversion (PNG/JPG/WebP), cropping, color grading, watermarking, EXIF stripping, and bulk ZIP processing.
- **FR-03 PDF & Document Studio:** Local browser PDF merging, range splitting, page reordering/rotation/deletion, image-to-PDF, PDF-to-PNG ZIP, and text extraction.
- **FR-04 Client Outreach Studio:** Email syntax/typo/disposable validation, deduplication, CSV import, `{{name}}`/`{{company}}` personalization, consent confirmation, and `.eml` ZIP export.
- **FR-05 SEO & Content Studio:** TF-IDF keyword extraction, keyword density verification, HTML/Open Graph meta tag generator with SERP preview, YouTube titles, hashtags, and hooks.
- **FR-06 Freelancer Business Studio:** Print-ready PDF proposal, invoice, quotation, and contract template generation, pricing & profit calculators, and standalone HTML portfolio export.
- **FR-07 AI Creative Studio & Integrations:** Prompt builder, bulk CSV prompt builder, native Web Speech voiceover preview, owner's Custom Gemini Image & Voiceover links, and 30+ verified official AI platforms.
- **FR-08 User Workspace:** Local favorites, recent tools, saved prompts, processing history, and JSON backup/restore.

## 2. Non-Functional Requirements
- **Privacy & Security:** Browser-native execution for sensitive files; SSRF IP validation on optional local Python backend; no raw passwords stored in browser storage.
- **Performance:** Route-level code splitting, lazy-loaded PDF.js worker, lightweight CSS 3D glassmorphism, and reduced-motion accessibility toggle.
- **Responsiveness:** Mobile-first design with dedicated mobile bottom navigation and zero horizontal overflow.
- **Zero-Cost Architecture:** 100% open-source stack deployable on free hosting tiers.
