#!/usr/bin/env bash
set -euo pipefail

command -v gcloud >/dev/null 2>&1 || { echo "gcloud não encontrado"; exit 1; }
command -v firebase >/dev/null 2>&1 || { echo "firebase CLI não encontrado"; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "npm não encontrado"; exit 1; }

read -rp "Project ID (ex: meusistema-prod): " PROJECT_ID
REGION="${REGION:-us-central1}"
SERVICE="${SERVICE:-qrdesk-backend}"

read -rp "JWT_SECRET (chave forte): " JWT_SECRET
read -rp "Usar Cloud SQL via Socket? (1=sim, 0=não) [0]: " DB_USE_SOCKET
DB_USE_SOCKET="${DB_USE_SOCKET:-0}"

if [ "$DB_USE_SOCKET" = "1" ]; then
  read -rp "DB_INSTANCE_CONNECTION_NAME (projeto:regiao:instancia): " DB_INSTANCE_CONNECTION_NAME
  DB_HOST=""
  DB_PORT="5432"
else
  read -rp "DB_HOST: " DB_HOST
  read -rp "DB_PORT [5432]: " DB_PORT
  DB_PORT="${DB_PORT:-5432}"
  DB_INSTANCE_CONNECTION_NAME=""
fi
read -rp "DB_NAME [qrdesk_db]: " DB_NAME; DB_NAME="${DB_NAME:-qrdesk_db}"
read -rp "DB_USER [postgres]: " DB_USER; DB_USER="${DB_USER:-postgres}"
read -rp "DB_PASSWORD: " DB_PASSWORD

gcloud auth login
gcloud config set project "$PROJECT_ID"
gcloud config set run/region "$REGION"

IMAGE="gcr.io/$PROJECT_ID/$SERVICE:latest"
gcloud builds submit --tag "$IMAGE" server

gcloud run deploy "$SERVICE" \
  --image "$IMAGE" \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production \
  --set-env-vars PORT=8080 \
  --set-env-vars JWT_SECRET="$JWT_SECRET" \
  --set-env-vars DB_HOST="$DB_HOST" \
  --set-env-vars DB_PORT="$DB_PORT" \
  --set-env-vars DB_NAME="$DB_NAME" \
  --set-env-vars DB_USER="$DB_USER" \
  --set-env-vars DB_PASSWORD="$DB_PASSWORD" \
  --set-env-vars DB_USE_SOCKET="$DB_USE_SOCKET" \
  --set-env-vars DB_INSTANCE_CONNECTION_NAME="$DB_INSTANCE_CONNECTION_NAME" \
  --set-env-vars FRONTEND_URL="https://$PROJECT_ID.web.app" \
  --set-env-vars CLIENT_URL="https://$PROJECT_ID.web.app"

SERVICE_URL="$(gcloud run services describe "$SERVICE" --format='value(status.url)')"
echo "Cloud Run publicado em: $SERVICE_URL"

# Atualiza .firebaserc
sed -i.bak "s/SEU_FIREBASE_PROJECT_ID/${PROJECT_ID}/g" .firebaserc || true

# Atualiza firebase.json (serviceId e region)
node - <<'NODE'
const fs = require('fs');
const proj = process.env.PROJECT_ID;
const region = process.env.REGION || 'us-central1';
const service = process.env.SERVICE || 'qrdesk-backend';
const f = 'firebase.json';
const data = JSON.parse(fs.readFileSync(f,'utf8'));
if (data.hosting && Array.isArray(data.hosting.rewrites)) {
  for (const r of data.hosting.rewrites) {
    if (r.run) { r.run.serviceId = service; r.run.region = region; }
  }
}
fs.writeFileSync(f, JSON.stringify(data,null,2));
NODE

(cd client && npm run build)
firebase deploy --only hosting --project "$PROJECT_ID"

echo "Deploy concluído: https://$PROJECT_ID.web.app"

