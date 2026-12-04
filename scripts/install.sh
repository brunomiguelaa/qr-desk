#!/usr/bin/env bash
set -euo pipefail

echo "Instalando dependências..."
npm install
(cd server && npm install)
(cd client && npm install)

if [ ! -f server/.env ] && [ -f server/.env.example ]; then
  cp server/.env.example server/.env
  echo "Criado server/.env a partir de .env.example"
fi

if [ "${WITH_BUILD:-}" = "1" ]; then
  echo "Gerando build do frontend..."
  (cd client && npm run build)
fi

echo "Concluído."

