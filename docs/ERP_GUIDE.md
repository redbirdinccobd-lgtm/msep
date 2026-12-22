# SOHEL ENTERPRISE ERP — Guide

- **Stack**: Angular 21 SSR + Tailwind CSS v4 + Express 5 + Firebase Firestore & Google Auth + `@google/genai` Interactions API.
- **Admin Bootstrap**: Verified Google account `redbird.inc.co.bd@gmail.com`. Assign roles (`admin`, `manager`, `accountant`, `supervisor`, `worker`) under **Settings → Users & RBAC**.
- **QR Verification**: Public `/verify?ref=<REF_NO>` reads `/publicDocVerify/{refNo}` (authenticity status & checksum only; zero PII or financial exposure).
- **AI Environment**: Set `GEMINI_API_KEY` server-side in AI Studio Settings > Secrets. Never exposed to frontend.
- **Backup**: Export full JSON snapshot anytime from **Settings → Company & Backup**.
