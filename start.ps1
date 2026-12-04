# Script de Inicialização Rápida - QRDesk
# Execute este script para iniciar o sistema completo

Write-Host "🚀 INICIANDO QRDESK" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""

# Verificar se as dependências estão instaladas
Write-Host "🔍 Verificando instalação..." -ForegroundColor Yellow

if (!(Test-Path "node_modules")) {
    Write-Host "❌ Dependências não instaladas!" -ForegroundColor Red
    Write-Host "Execute primeiro: .\install.ps1" -ForegroundColor Yellow
    Read-Host "Pressione Enter para sair"
    exit 1
}

if (!(Test-Path "server\node_modules")) {
    Write-Host "❌ Dependências do servidor não instaladas!" -ForegroundColor Red
    Write-Host "Execute: cd server && npm install" -ForegroundColor Yellow
    Read-Host "Pressione Enter para sair"
    exit 1
}

if (!(Test-Path "client\node_modules")) {
    Write-Host "❌ Dependências do cliente não instaladas!" -ForegroundColor Red
    Write-Host "Execute: cd client && npm install" -ForegroundColor Yellow
    Read-Host "Pressione Enter para sair"
    exit 1
}

# Verificar arquivos .env
if (!(Test-Path "server\.env")) {
    Write-Host "⚠️ Arquivo server\.env não encontrado!" -ForegroundColor Yellow
    Write-Host "Criando a partir do exemplo..." -ForegroundColor Cyan
    Copy-Item "server\.env.example" "server\.env"
    Write-Host "✅ Arquivo criado! Configure as variáveis antes de continuar." -ForegroundColor Green
}

if (!(Test-Path "client\.env")) {
    Write-Host "⚠️ Arquivo client\.env não encontrado!" -ForegroundColor Yellow
    Write-Host "Criando a partir do exemplo..." -ForegroundColor Cyan
    Copy-Item "client\.env.example" "client\.env"
    Write-Host "✅ Arquivo criado!" -ForegroundColor Green
}

Write-Host ""
Write-Host "🔄 Iniciando serviços..." -ForegroundColor Cyan
Write-Host ""
Write-Host "📋 O sistema será executado em:" -ForegroundColor Blue
Write-Host "   Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "   Backend:  http://localhost:3001" -ForegroundColor White
Write-Host ""
Write-Host "⚠️ Para parar o sistema, pressione Ctrl+C" -ForegroundColor Yellow
Write-Host ""

# Aguardar confirmação
Read-Host "Pressione Enter para iniciar o sistema"

# Executar o sistema
try {
    npm run dev
} catch {
    Write-Host ""
    Write-Host "❌ Erro ao iniciar o sistema!" -ForegroundColor Red
    Write-Host "Verifique se:" -ForegroundColor Yellow
    Write-Host "  - PostgreSQL está rodando" -ForegroundColor White
    Write-Host "  - Arquivos .env estão configurados" -ForegroundColor White
    Write-Host "  - Banco de dados foi inicializado" -ForegroundColor White
    Write-Host ""
    Read-Host "Pressione Enter para sair"
}