# QRDesk — Instalação e Uso (Modo Backend Express + PostgreSQL)

## Requisitos
- Node.js 18 ou superior
- npm 8 ou superior
- PostgreSQL 13 ou superior
- Porta do backend: `3001` (ajustável em `server/.env`)
- Porta do frontend: `3000` (desenvolvimento) ou servido pelo backend em produção

## Variáveis de Ambiente
Crie `server/.env` (ou copie de `server/.env.example`) e ajuste:
```
NODE_ENV=production
PORT=3001
FRONTEND_URL=http://localhost:3000
CLIENT_URL=http://localhost:3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=qrdesk_db
DB_USER=postgres
DB_PASSWORD=
JWT_SECRET=troque_este_segredo
```

## Instalação
### Windows (PowerShell)
```
./scripts/install.ps1
```
Opcional: gerar build do frontend durante a instalação
```
./scripts/install.ps1 -WithBuild
```

### Linux/Mac
```
bash scripts/install.sh
```
Defina `WITH_BUILD=1` para gerar build do frontend:
```
WITH_BUILD=1 bash scripts/install.sh
```

## Uso em Desenvolvimento
- Inicie backend e frontend juntos:
```
./scripts/start_dev.ps1   # Windows
# ou
bash scripts/start_dev.sh # Linux/Mac
```
- Acesse `http://localhost:3000`
- API em `http://localhost:3001`

## Uso em Produção (sem IDE)
- Gere o build do frontend e suba o backend servindo os estáticos:
```
./scripts/start_prod.ps1          # Windows
# ou
bash scripts/start_prod.sh        # Linux/Mac
```
- Produção serve `client/build` pelo Express quando `NODE_ENV=production`.
- Acesse pela porta configurada (`PORT`), ex.: `http://localhost:3001`

## Banco de Dados
- Configure o PostgreSQL conforme suas credenciais
- Opcional: inicialização rápida
```
cd server
npm run init-db
```

## Comandos Úteis
- Instalar tudo: `npm run install-all`
- Build frontend: `npm run build`
- Backend produção: `npm run start:prod`
- Backend desenvolvimento: `npm run server`
- Lint backend: `cd server && npm run lint`

## Troubleshooting
- Erros de conexão com banco:
  - Verifique `DB_HOST/PORT/NAME/USER/PASSWORD` em `server/.env`
- CORS/socket:
  - Ajuste `FRONTEND_URL/CLIENT_URL` em `server/.env`
- Porta ocupada:
  - Mude `PORT` em `server/.env`

## Restaurar Ponto de Restauração
- Backups ficam em `backups/`
- Para restaurar, copie o conteúdo do ponto desejado para a raiz do projeto e reinicie.

