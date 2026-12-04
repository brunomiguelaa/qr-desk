# Script de Instalação Automática - QRDesk
# Execute este script como Administrador no PowerShell

Write-Host "🚀 QRDESK - INSTALAÇÃO AUTOMÁTICA" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Green
Write-Host ""

# Verificar se Node.js está instalado
Write-Host "🔍 Verificando Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>$null
    $npmVersion = npm --version 2>$null
    
    if ($nodeVersion -and $npmVersion) {
        Write-Host "✅ Node.js encontrado: $nodeVersion" -ForegroundColor Green
        Write-Host "✅ npm encontrado: $npmVersion" -ForegroundColor Green
    } else {
        throw "Node.js não encontrado"
    }
} catch {
    Write-Host "❌ Node.js não está instalado ou não está no PATH!" -ForegroundColor Red
    Write-Host "📋 Por favor:" -ForegroundColor Yellow
    Write-Host "   1. Baixe o Node.js em: https://nodejs.org/" -ForegroundColor White
    Write-Host "   2. Execute o instalador marcando 'Add to PATH'" -ForegroundColor White
    Write-Host "   3. Reinicie o PowerShell" -ForegroundColor White
    Write-Host "   4. Execute este script novamente" -ForegroundColor White
    Write-Host ""
    Read-Host "Pressione Enter para sair"
    exit 1
}

# Verificar se PostgreSQL está instalado
Write-Host ""
Write-Host "🔍 Verificando PostgreSQL..." -ForegroundColor Yellow
try {
    $psqlVersion = psql --version 2>$null
    if ($psqlVersion) {
        Write-Host "✅ PostgreSQL encontrado: $psqlVersion" -ForegroundColor Green
    } else {
        throw "PostgreSQL não encontrado"
    }
} catch {
    Write-Host "⚠️ PostgreSQL não encontrado!" -ForegroundColor Yellow
    Write-Host "📋 Baixe em: https://www.postgresql.org/download/" -ForegroundColor White
    $continue = Read-Host "Deseja continuar mesmo assim? (s/N)"
    if ($continue -ne "s" -and $continue -ne "S") {
        exit 1
    }
}

Write-Host ""
Write-Host "📦 Iniciando instalação das dependências..." -ForegroundColor Yellow
Write-Host ""

# Instalar dependências da raiz
Write-Host "🔧 Instalando dependências da raiz..." -ForegroundColor Cyan
try {
    npm install
    Write-Host "✅ Dependências da raiz instaladas!" -ForegroundColor Green
} catch {
    Write-Host "❌ Erro ao instalar dependências da raiz" -ForegroundColor Red
    exit 1
}

# Instalar dependências do servidor
Write-Host ""
Write-Host "🔧 Instalando dependências do servidor..." -ForegroundColor Cyan
try {
    Set-Location server
    npm install
    Set-Location ..
    Write-Host "✅ Dependências do servidor instaladas!" -ForegroundColor Green
} catch {
    Write-Host "❌ Erro ao instalar dependências do servidor" -ForegroundColor Red
    Set-Location ..
    exit 1
}

# Instalar dependências do cliente
Write-Host ""
Write-Host "🔧 Instalando dependências do cliente..." -ForegroundColor Cyan
try {
    Set-Location client
    npm install
    Set-Location ..
    Write-Host "✅ Dependências do cliente instaladas!" -ForegroundColor Green
} catch {
    Write-Host "❌ Erro ao instalar dependências do cliente" -ForegroundColor Red
    Set-Location ..
    exit 1
}

# Criar arquivos .env se não existirem
Write-Host ""
Write-Host "⚙️ Configurando arquivos de ambiente..." -ForegroundColor Cyan

if (!(Test-Path "server\.env")) {
    Copy-Item "server\.env.example" "server\.env"
    Write-Host "✅ Arquivo server\.env criado" -ForegroundColor Green
} else {
    Write-Host "ℹ️ Arquivo server\.env já existe" -ForegroundColor Blue
}

if (!(Test-Path "client\.env")) {
    Copy-Item "client\.env.example" "client\.env"
    Write-Host "✅ Arquivo client\.env criado" -ForegroundColor Green
} else {
    Write-Host "ℹ️ Arquivo client\.env já existe" -ForegroundColor Blue
}

Write-Host ""
Write-Host "🎉 INSTALAÇÃO CONCLUÍDA COM SUCESSO!" -ForegroundColor Green
Write-Host "================================================================" -ForegroundColor Green
Write-Host ""
Write-Host "📋 PRÓXIMOS PASSOS:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. 🔧 Configure o PostgreSQL:" -ForegroundColor White
Write-Host "   psql -U postgres -f server\scripts\setup-database.sql" -ForegroundColor Gray
Write-Host ""
Write-Host "2. ⚙️ Edite os arquivos .env com suas configurações:" -ForegroundColor White
Write-Host "   - server\.env (configurações do banco)" -ForegroundColor Gray
Write-Host "   - client\.env (URLs da API)" -ForegroundColor Gray
Write-Host ""
Write-Host "3. 🗄️ Inicialize o banco de dados:" -ForegroundColor White
Write-Host "   cd server && node scripts\initDatabase.js" -ForegroundColor Gray
Write-Host ""
Write-Host "4. 🚀 Execute o sistema:" -ForegroundColor White
Write-Host "   npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "📖 Para mais detalhes, consulte o README.md" -ForegroundColor Blue
Write-Host ""
Read-Host "Pressione Enter para finalizar"