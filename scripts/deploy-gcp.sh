#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-planning-with-ai-df813}"
REGION="${REGION:-asia-southeast1}"
SERVICE_NAME="${SERVICE_NAME:-sohel-erp}"
AR_REPO="${AR_REPO:-sohel-erp}"
IMAGE_TAG="${IMAGE_TAG:-$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M%S)}"
IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${AR_REPO}/${SERVICE_NAME}:${IMAGE_TAG}"
HOSTING_URL="https://${PROJECT_ID}.web.app"
FIREBASE_APP_URL="https://${PROJECT_ID}.firebaseapp.com"
EXTRA_ORIGINS="${EXTRA_ORIGINS:-}"

echo "==> Configuring GCP project: ${PROJECT_ID} (${REGION})"
gcloud config set project "${PROJECT_ID}" >/dev/null

echo "==> Enabling required GCP APIs (idempotent)"
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  iam.googleapis.com \
  iamcredentials.googleapis.com \
  firestore.googleapis.com \
  firebase.googleapis.com \
  generativelanguage.googleapis.com \
  --project="${PROJECT_ID}"

echo "==> Ensuring Artifact Registry repository exists: ${AR_REPO}"
if ! gcloud artifacts repositories describe "${AR_REPO}" \
  --location="${REGION}" \
  --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud artifacts repositories create "${AR_REPO}" \
    --repository-format=docker \
    --location="${REGION}" \
    --description="SOHEL ENTERPRISE ERP container images" \
    --project="${PROJECT_ID}"
fi

echo "==> Resolving Cloud Run runtime service account"
PROJECT_NUMBER="$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')"
RUNTIME_SA="$(gcloud run services describe "${SERVICE_NAME}" \
  --region="${REGION}" \
  --project="${PROJECT_ID}" \
  --format='value(spec.template.spec.serviceAccountName)' 2>/dev/null || true)"
if [[ -z "${RUNTIME_SA}" ]]; then
  RUNTIME_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
fi
echo "    Runtime SA: ${RUNTIME_SA}"

echo "==> Checking Secret Manager secrets & granting least-privilege secretAccessor"
SECRET_FLAGS=()
for SECRET_NAME in GEMINI_API_KEY SMS_API_URL SMS_API_KEY SMS_SENDER_ID; do
  if gcloud secrets describe "${SECRET_NAME}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    echo "    Granting roles/secretmanager.secretAccessor on secret: ${SECRET_NAME}"
    gcloud secrets add-iam-policy-binding "${SECRET_NAME}" \
      --member="serviceAccount:${RUNTIME_SA}" \
      --role="roles/secretmanager.secretAccessor" \
      --project="${PROJECT_ID}" >/dev/null
    SECRET_FLAGS+=("${SECRET_NAME}=${SECRET_NAME}:latest")
  elif [[ "${SECRET_NAME}" == "GEMINI_API_KEY" ]]; then
    echo "ERROR: Required secret GEMINI_API_KEY does not exist in Secret Manager for project ${PROJECT_ID}." >&2
    echo "Create it first with: printf '%s' \"\$GEMINI_API_KEY\" | gcloud secrets create GEMINI_API_KEY --data-file=- --project=${PROJECT_ID}" >&2
    exit 1
  else
    echo "    Optional secret ${SECRET_NAME} not found; skipping."
  fi
done

SECRETS_ARG="$(IFS=,; echo "${SECRET_FLAGS[*]}")"

echo "==> Building and pushing container image: ${IMAGE_URI}"
gcloud builds submit \
  --tag "${IMAGE_URI}" \
  --project="${PROJECT_ID}"

echo "==> Deploying Cloud Run service: ${SERVICE_NAME}"
gcloud run deploy "${SERVICE_NAME}" \
  --image="${IMAGE_URI}" \
  --region="${REGION}" \
  --project="${PROJECT_ID}" \
  --platform=managed \
  --port=8080 \
  --cpu=1 \
  --memory=1Gi \
  --min-instances=0 \
  --max-instances=10 \
  --concurrency=80 \
  --timeout=300 \
  --session-affinity \
  --allow-unauthenticated \
  --set-env-vars="NODE_ENV=production,FIREBASE_PROJECT_ID=${PROJECT_ID}" \
  --set-secrets="${SECRETS_ARG}"

SERVICE_URL="$(gcloud run services describe "${SERVICE_NAME}" \
  --region="${REGION}" \
  --project="${PROJECT_ID}" \
  --format='value(status.url)')"
SERVICE_URL="${SERVICE_URL%/}"
LIVE_WS_ORIGIN="${SERVICE_URL/https:\/\//wss:\/\/}"
CORS_ALLOWED="${SERVICE_URL},${HOSTING_URL},${FIREBASE_APP_URL}"
if [[ -n "${EXTRA_ORIGINS}" ]]; then
  CORS_ALLOWED="${CORS_ALLOWED},${EXTRA_ORIGINS}"
fi

echo "==> Updating APP_URL, CORS_ALLOWED_ORIGINS, and LIVE_WS_ORIGIN"
gcloud run services update "${SERVICE_NAME}" \
  --region="${REGION}" \
  --project="${PROJECT_ID}" \
  --update-env-vars="^|^APP_URL=${HOSTING_URL}|CORS_ALLOWED_ORIGINS=${CORS_ALLOWED}|LIVE_WS_ORIGIN=${LIVE_WS_ORIGIN}"

if command -v firebase >/dev/null 2>&1; then
  echo "==> Deploying Firestore rules & Firebase Hosting rewrite"
  firebase deploy --only firestore:rules,hosting --project "${PROJECT_ID}"
else
  echo "==> Firebase CLI not installed; skipping 'firebase deploy --only firestore:rules,hosting'."
fi

echo "==> Running post-deploy smoke tests against ${SERVICE_URL}"
HEALTH_BODY="$(curl -fsS "${SERVICE_URL}/api/health")"
echo "    /api/health -> ${HEALTH_BODY}"
echo "${HEALTH_BODY}" | grep -q '"ok":true' || { echo "FAIL: /api/health did not return ok:true" >&2; exit 1; }

if curl -fsS "${SERVICE_URL}/" | grep -qE "se-erp-console-9d23|/admin\""; then
  echo "FAIL: Admin route leak detected on /" >&2
  exit 1
fi
echo "    / -> CLEAN (zero admin leak)"

ADMIN_STATUS="$(curl -s -o /dev/null -w "%{http_code}" "${SERVICE_URL}/admin")"
if [[ "${ADMIN_STATUS}" != "302" ]]; then
  echo "FAIL: Expected /admin -> 302, got ${ADMIN_STATUS}" >&2
  exit 1
fi
echo "    /admin -> ${ADMIN_STATUS}"

MISSING_STATUS="$(curl -s -o /dev/null -w "%{http_code}" "${SERVICE_URL}/chunk-DOES-NOT-EXIST.js")"
if [[ "${MISSING_STATUS}" != "404" ]]; then
  echo "FAIL: Expected /chunk-DOES-NOT-EXIST.js -> 404, got ${MISSING_STATUS}" >&2
  exit 1
fi
echo "    /chunk-DOES-NOT-EXIST.js -> ${MISSING_STATUS}"

echo ""
echo "Deployment complete!"
echo "  Cloud Run URL:   ${SERVICE_URL}"
echo "  Short URL:       ${HOSTING_URL}"
echo "  Live WS Origin:  ${LIVE_WS_ORIGIN}"
