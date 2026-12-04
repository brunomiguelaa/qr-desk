#!/usr/bin/env bash
set -euo pipefail

echo "Gerando build do frontend..."
(cd client && npm run build)

echo "Iniciando backend em produção..."
export NODE_ENV=production
(cd server && node server.js)

