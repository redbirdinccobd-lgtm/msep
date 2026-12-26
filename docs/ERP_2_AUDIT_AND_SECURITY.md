# SOHEL ENTERPRISE ERP 2.0 — Audit, Security, Migration & Cloud Run Guide

## 1. Source Code & Architecture Audit Summary
- **Stack**: Angular 21 SSR (`@angular/ssr` + `@angular/core` ~21.0), Tailwind CSS v4, Express 5 (`src/server.ts`), WebSocket (`ws`), `@google/genai` (Gemini API + Live Voice API), Firebase Auth & Cloud Firestore (`planning-with-ai-df813`, DB `ai-studio-9d23fb11-5a2b-4215-b371-1b00d5824010`).
- **Route Code Splitting**: Verified all routes (`/`, `/admin`, `/card`, `/verify`, `/share`) use lazy `loadComponent` imports with chunk-load retry logic (`src/app/app.routes.ts`).
- **Production Dependency Audit (`npm audit --omit=dev`)**:
  - **22 advisories reported** (`critical: 2`, `high: 15`, `moderate: 5`, `low: 0`).
  - Notable flagged packages: `@angular/common`, `@angular/core`, `@angular/router`, `@angular/platform-server`, `@angular/ssr`, `xlsx`, `dompurify`, `body-parser`, `qs`, `cross-spawn`, `proxy-addr`, `hono`, `protobufjs`, `zod`.
  - **Action Taken & Safe Upgrade Path**: `package.json` and `package-lock.json` were intentionally kept synchronized and pinned so Cloud Run `npm ci` builds deterministically without breaking Angular 21 compatibility. Schedule a controlled maintenance upgrade to Angular `>=21.2.17` (and evaluate replacing `xlsx` with a maintained spreadsheet exporter if parsing untrusted user uploads).
- **Secrets & Credential Boundary**: No private API keys or service-account credentials are hardcoded in source code or frontend bundles. `GEMINI_API_KEY`, `SMS_API_URL`, `SMS_API_KEY`, and `SMS_SENDER_ID` remain server-only via `process.env`.

## 2. Security Safeguards Implemented (ERP 2.0)
- **Server-Side Authentication**: All protected endpoints (`POST /api/ai/chat`, `/api/ai/tts`, `/api/ai/transcribe`, `/api/ai/extract-items`, `/api/sms/send`) and the Live Voice WebSocket (`/api/ai/live` `init` handshake) verify Firebase ID tokens (RS256 signature via Google's public `securetoken` certificates, checking `aud`, `iss`, `sub`, `exp`, `iat`). `GET /api/health` remains public for Cloud Run probes.
- **CORS & WebSocket Origin Allowlist**: Replaced wildcard CORS with a strict allowlist (`localhost`, `127.0.0.1`, `*.run.app`, `*.web.app`, `*.firebaseapp.com`, `APP_URL`, and optional `CORS_ALLOWED_ORIGINS`).
- **Rate Limiting**: Zero-dependency sliding-window rate limits per IP (`120/min` API baseline, `25/min` AI chat, `30/min` TTS, `20/min` transcribe, `12/min` OCR extraction, `8/min` SMS send).
- **SSRF Protection**: `SMS_API_URL` requires `https:` and blocks loopback, private RFC1918, and link-local metadata hosts (`169.254.169.254`).
- **HTTP Security Headers**: `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Permissions-Policy: microphone=(self), camera=()`, `Strict-Transport-Security` (over HTTPS), and baseline `Content-Security-Policy`.
- **Production Error Handling**: Unhandled `/api/*` errors return clean JSON without leaking stack traces.
- **Firestore Security Rules (`firestore.rules`)**: Default-deny catch-all rule (`allow read, write: if false`), email-verified checks, strict schema validation, immutable `auditLogs` & `inventoryTransactions`, append-only `financeEntries`, admin-only deletes, and public read-by-ID only for `publicDocVerify` and `publicRequestStatus`.
- **Role-Based Navigation**: Sidebar and mobile drawer filter visible modules per role (`worker` sees focused field portal; `supervisor` excludes confidential accounts/reports; `manager`/`admin` retain full ERP access).

## 3. Financial Integrity & Backward-Compatible Data Notes
- **Poisha-Exact Arithmetic (`src/app/finance-math.ts`)**: All quotation totals, VAT, discounts, advances, receivables, payables, and cashbook rollups use integer poisha (`×100`) arithmetic to prevent floating-point drift.
- **Idempotent Ledger Posting**: `ErpDataService.addFinanceEntry(..., idempotencyKey)` uses a sanitized deterministic Firestore document ID and checks existence before writing, preventing duplicate payment entries from double-clicks or network retries.
- **Zero Destructive Migrations**: All existing Firestore collections and document shapes remain 100% compatible. Existing records require no manual deletion or rewrite.

## 4. PWA & Android APK Notes
- Valid `public/manifest.webmanifest` and synced `public/manifest.json` with verified PNG icons (`192x192`, `512x512`, `maskable 512x512`) and `apple-touch-icon.png`.
- Offline-safe service worker (`public/sw.js`) caches only same-origin shell/static assets and bypasses `/api/*`, WebSocket upgrades, and `.mp4` streaming range requests. Served with `Cache-Control: no-cache`.
- Live `Online/Offline` and `Update Ready` banner (`app-pwa-status`).
- Digital Asset Links served cleanly from `/.well-known/assetlinks.json` (replace placeholder SHA-256 fingerprint after signing your Android APK via PWABuilder or Bubblewrap).

## 5. Google Cloud Run Deployment (`asia-southeast1`)
- **Build & Deploy**:
  ```bash
  gcloud run deploy sohel-enterprise-erp \
    --source . \
    --region asia-southeast1 \
    --platform managed \
    --allow-unauthenticated \
    --port 8080 \
    --min-instances 0 \
    --max-instances 5 \
    --concurrency 80 \
    --memory 1Gi \
    --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest
  ```
- **Optional Environment Variables**: `APP_URL`, `FIREBASE_PROJECT_ID`, `CORS_ALLOWED_ORIGINS`, `SMS_API_URL`, `SMS_API_KEY`, `SMS_SENDER_ID` (see `.env.example`).
- **Health Check Path**: `GET /api/health` (returns JSON with `ok: true` and `aiConfigured` boolean).
- **Graceful Shutdown**: Handles `SIGTERM` / `SIGINT`, closes active WebSockets, then drains the HTTP server cleanly.
- **Rollback**: List revisions via `gcloud run revisions list --service sohel-enterprise-erp --region asia-southeast1`, then shift 100% traffic to the previous healthy revision using `gcloud run services update-traffic`.
- **Budget Controls**: Configure Google Cloud Billing Budgets & Alerts (e.g., 50%, 80%, 100% monthly thresholds) in the Cloud Console. Even with `--min-instances 0`, egress, build minutes, Firestore reads/writes, and Gemini API usage can incur charges.

## 6. Verification Checklist
- Run `npm run lint` (ESLint + Angular template accessibility rules).
- Run `npm run build` (Angular 21 SSR + Express production bundle).
- Run `npx vitest run src/app/finance-math.spec.ts` (poisha arithmetic & idempotency unit tests).
- Smoke-test `PORT=3099 node dist/server/server.mjs` verifying `/`, `/admin`, `/verify`, `/card`, `/share`, `/api/health`, `/manifest.webmanifest`, `/sw.js`, `/.well-known/assetlinks.json`, `/hero-showreel.mp4`, and verifying unauthenticated `POST /api/ai/chat` returns `401`.
