#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${PROJECT_ID:?Defina PROJECT_ID}"
REGION="${REGION:-us-central1}"
SERVICE="${SERVICE:-qrdesk-backend}"
IMAGE="${IMAGE:-gcr.io/$PROJECT_ID/$SERVICE:latest}"

gcloud config set project "$PROJECT_ID"
gcloud config set run/region "$REGION"

gcloud builds submit --tag "$IMAGE" server

gcloud run deploy "$SERVICE" \
  --image "$IMAGE" \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production \
  --set-env-vars PORT=8080 \
  --set-env-vars JWT_SECRET="${JWT_SECRET:-change_me}" \
  --set-env-vars DB_HOST="${DB_HOST:-}" \
  --set-env-vars DB_PORT="${DB_PORT:-5432}" \
  --set-env-vars DB_NAME="${DB_NAME:-qrdesk_db}" \
  --set-env-vars DB_USER="${DB_USER:-postgres}" \
  --set-env-vars DB_PASSWORD="${DB_PASSWORD:-}" \
  --set-env-vars DB_USE_SOCKET="${DB_USE_SOCKET:-0}" \
  --set-env-vars DB_INSTANCE_CONNECTION_NAME="${DB_INSTANCE_CONNECTION_NAME:-}" \
  --set-env-vars FRONTEND_URL="https://${PROJECT_ID}.web.app" \
  --set-env-vars CLIENT_URL="https://${PROJECT_ID}.web.app"

echo "Cloud Run deploy finalizado. Ajuste firebase.json se necessário."

