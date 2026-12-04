#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${PROJECT_ID:?Defina PROJECT_ID}"

firebase login
(cd client && npm run build)

sed -i.bak "s/SEU_FIREBASE_PROJECT_ID/${PROJECT_ID}/g" .firebaserc || true

firebase deploy --only hosting --project "$PROJECT_ID"

echo "Deploy de Hosting concluído."

