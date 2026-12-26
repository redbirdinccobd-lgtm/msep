# SOHEL ENTERPRISE ERP — CI/CD, Cloud Run Short URL & Admin Android APK Setup

This guide covers one-time setup for **Cloud Run (`asia-southeast1`)**, **Firebase Hosting short URL**, **GitHub Actions CI/CD**, **Dedicated Admin Android TWA APK**, and **AI Studio GitHub Sync compatibility**.

---

## 1. Architecture Summary

- **Public Short URL (Firebase Hosting rewrite):** `https://planning-with-ai-df813.web.app`
- **Cloud Run Service:** `sohel-erp` in `asia-southeast1` (`PORT=8080`, `node dist/server/server.mjs`)
- **Live Voice WebSockets:** Directly routed to Cloud Run (`wss://sohel-erp-....a.run.app/api/ai/live`) via `/api/health` → `liveWsOrigin` (set by `LIVE_WS_ORIGIN`) so Firebase Hosting proxy never breaks WebSocket upgrades.
- **Private Admin ERP Route:** `/se-erp-console-9d23` (never exposed in `/`, `public/manifest.webmanifest`, `public/robots.txt`, or CI artifacts).
- **Named Firestore Database:** `ai-studio-9d23fb11-5a2b-4215-b371-1b00d5824010` (`firestore.rules`).

---

## 2. One-Time GCP & Secret Manager Setup

```bash
export PROJECT_ID="planning-with-ai-df813"
export REGION="asia-southeast1"

# Create required Gemini API key secret (never commit to Git)
printf '%s' "YOUR_GEMINI_API_KEY" | gcloud secrets create GEMINI_API_KEY \
  --data-file=- --project="${PROJECT_ID}"

# Optional SMS gateway secrets
# printf '%s' "https://..." | gcloud secrets create SMS_API_URL --data-file=- --project="${PROJECT_ID}"
# printf '%s' "..." | gcloud secrets create SMS_API_KEY --data-file=- --project="${PROJECT_ID}"
# printf '%s' "..." | gcloud secrets create SMS_SENDER_ID --data-file=- --project="${PROJECT_ID}"

# Run idempotent APIs + Artifact Registry + Cloud Run + Hosting + Smoke test script
./scripts/deploy-gcp.sh
```

After the first deploy:
1. Open **Firebase Console → Authentication → Settings → Authorized Domains**.
2. Add your Cloud Run hostname (`sohel-erp-<hash>-as.a.run.app`), `planning-with-ai-df813.web.app`, and any custom domain.

---

## 3. Custom Short Domain DNS (Optional)

To attach a custom domain (e.g., `sohelenterprise.com.bd`):
1. Open **Firebase Hosting** (or **Cloud Run → Domain Mappings** in `asia-southeast1`) and add the domain.
2. Add the exact `A` / `AAAA` / `TXT` / `CNAME` records shown in the console at your DNS registrar.
3. Add the domain to **Firebase Auth → Authorized Domains** and set the GitHub Repository Variable `EXTRA_ORIGINS` (comma-separated, e.g., `https://sohelenterprise.com.bd`).
4. For the Admin TWA APK to open that custom domain directly, set `ADMIN_HOST=sohelenterprise.com.bd`.

---

## 4. Workload Identity Federation (Recommended for GitHub Actions)

```bash
export PROJECT_ID="planning-with-ai-df813"
export PROJECT_NUMBER="$(gcloud projects describe ${PROJECT_ID} --format='value(projectNumber)')"
export GITHUB_REPO="YOUR_ORG/YOUR_REPO"
export SA_NAME="github-deployer"

gcloud iam service-accounts create "${SA_NAME}" \
  --display-name="GitHub Actions Cloud Run Deployer" --project="${PROJECT_ID}"

for ROLE in \
  roles/run.admin \
  roles/artifactregistry.writer \
  roles/iam.serviceAccountUser \
  roles/secretmanager.viewer; do
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com" \
    --role="${ROLE}"
done

gcloud iam workload-identity-pools create "github-pool" \
  --location="global" --display-name="GitHub Pool" --project="${PROJECT_ID}"

gcloud iam workload-identity-pools providers create-oidc "github-provider" \
  --location="global" --workload-identity-pool="github-pool" \
  --display-name="GitHub Provider" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --project="${PROJECT_ID}"

gcloud iam service-accounts add-iam-policy-binding \
  "${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github-pool/attribute.repository/${GITHUB_REPO}" \
  --project="${PROJECT_ID}"
```

### Required GitHub Repository Secrets & Variables

**Secrets** (`Settings → Secrets and variables → Actions → Secrets`):
| Secret | Purpose |
| --- | --- |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | Full provider resource name (`projects/.../providers/github-provider`) |
| `GCP_SERVICE_ACCOUNT` | `github-deployer@planning-with-ai-df813.iam.gserviceaccount.com` |
| `GCP_SA_KEY` | Optional fallback JSON key if not using WIF |
| `ANDROID_KEYSTORE_BASE64` | Base64-encoded release `.jks` keystore for Admin APK signing |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Key alias inside the keystore |
| `ANDROID_KEY_PASSWORD` | Key password |

**Variables** (optional):
| Variable | Default / Example |
| --- | --- |
| `EXTRA_ORIGINS` | Comma-separated custom domains for `CORS_ALLOWED_ORIGINS` |
| `ADMIN_HOST` | `planning-with-ai-df813.web.app` (or custom domain without `https://`) |

---

## 5. Dedicated Admin Android TWA APK (`android-admin/`)

The `android-admin/` project builds a **Trusted Web Activity** (AGP `8.6.1`, Gradle `8.8`, SDK `35`, `androidbrowserhelper:2.5.0`) that launches directly into `https://<ADMIN_HOST>/se-erp-console-9d23` with **Chrome Custom Tabs fallback** (never raw WebView, ensuring Google Sign-In works cleanly without `disallowed_useragent`).

### Generate Release Keystore (Local Only — Never Commit)

```bash
mkdir -p android-admin/keystores
keytool -genkeypair -v \
  -keystore android-admin/keystores/sohel-erp-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias sohel-erp

# Extract SHA-256 fingerprint for Digital Asset Links
keytool -list -v \
  -keystore android-admin/keystores/sohel-erp-release.jks \
  -alias sohel-erp | grep SHA256

# Encode keystore for GitHub Secret ANDROID_KEYSTORE_BASE64
base64 -w 0 android-admin/keystores/sohel-erp-release.jks
```

### Sync Digital Asset Links (`public/.well-known/assetlinks.json`)
Replace `REPLACE_WITH_YOUR_ANDROID_KEYSTORE_SHA256_FINGERPRINT` in `public/.well-known/assetlinks.json` with your real SHA-256 fingerprint and redeploy so the TWA launches fullscreen without the browser address bar.

### Build Locally or via GitHub Actions
- **Local:** Copy `android-admin/keystore.properties.example` to `android-admin/keystore.properties`, fill in values, and run:
  ```bash
  cd android-admin && gradle --no-daemon assembleRelease bundleRelease
  ```
- **CI:** Run **Actions → Build Admin Android APK → Run workflow** (or push a `v*` tag), then download `sohel-erp-admin-android` containing `app-release.apk` and `app-release.aab`.
- **Install on Phone:** Transfer `app-release.apk`, enable *Install unknown apps* for your file manager/browser, tap to install, sign in with an authorized Google account (`redbird.inc.co.bd@gmail.com` or active staff), and grant Microphone/Camera permissions when prompted for Asha Voice AI and photo uploads.

---

## 6. AI Studio Compatibility Checklist

This repository remains 100% compatible with **AI Studio GitHub Sync**:
- `firebase-applet-config.json`, `Dockerfile`, `.env.example`, `package.json`, and `package-lock.json` remain intact and synchronized.
- `npm run dev` still serves on port `3000`.
- `npm start` runs `node dist/server/server.mjs` on `PORT=8080`.
- All Android files (`android-admin/`), CI workflows (`.github/`), scripts (`scripts/`), and `firebase-public/` are excluded via `.dockerignore` and never bloat the Cloud Run container image.
- Keystores, `keystore.properties`, `.env`, `.apk`, and `.aab` files are strictly gitignored.
