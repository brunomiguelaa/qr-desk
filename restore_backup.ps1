# Script de Restauração do Sistema de Chamados
# Descrição: Restaura um backup específico do sistema

param(
    [Parameter(Mandatory=$true)]
    [string]$BackupName,
    [switch]$Force
)

Write-Host "=== RESTAURANDO BACKUP ===" -ForegroundColor Green
Write-Host "Backup: $BackupName" -ForegroundColor Yellow

# Definir diretórios
$ProjectRoot = $PSScriptRoot
$BackupDir = Join-Path $ProjectRoot "backups"
$BackupPath = Join-Path $BackupDir $BackupName

# Verificar se o backup existe
if (!(Test-Path $BackupPath)) {
    Write-Host "❌ ERRO: Backup '$BackupName' não encontrado!" -ForegroundColor Red
    Write-Host "Backups disponíveis:" -ForegroundColor Yellow
    
    if (Test-Path $BackupDir) {
        Get-ChildItem $BackupDir -Directory | ForEach-Object {
            Write-Host "  - $($_.Name)" -ForegroundColor Cyan
        }
    } else {
        Write-Host "  Nenhum backup encontrado." -ForegroundColor Gray
    }
    exit 1
}

# Mostrar informações do backup
$backupInfoPath = Join-Path $BackupPath "BACKUP_INFO.md"
if (Test-Path $backupInfoPath) {
    Write-Host ""
    Write-Host "=== INFORMAÇÕES DO BACKUP ===" -ForegroundColor Cyan
    Get-Content $backupInfoPath | Select-Object -First 10 | ForEach-Object {
        Write-Host $_ -ForegroundColor Gray
    }
    Write-Host ""
}

# Confirmação
if (!$Force) {
    $confirmation = Read-Host "Deseja continuar com a restauração? (s/N)"
    if ($confirmation -ne 's' -and $confirmation -ne 'S') {
        Write-Host "Restauração cancelada." -ForegroundColor Yellow
        exit 0
    }
}

Write-Host "Iniciando restauração..." -ForegroundColor Yellow

# Lista de itens para restaurar
$ItemsToRestore = @(
    "client\src",
    "client\public", 
    "client\package.json",
    "client\package-lock.json",
    "client\.env",
    "client\.env.example",
    "client\tailwind.config.js",
    "client\README.md",
    "server\config",
    "server\database", 
    "server\middleware",
    "server\models",
    "server\routes",
    "server\scripts",
    "server\package.json",
    "server\package-lock.json",
    "server\.env",
    "server\.env.example",
    "server\index.js",
    "server\server.js",
    "README.md",
    "INSTALL-FIRST.md",
    "package.json",
    "package-lock.json",
    "install.ps1",
    "start.ps1"
)

foreach ($item in $ItemsToRestore) {
    $sourcePath = Join-Path $BackupPath $item
    $destPath = Join-Path $ProjectRoot $item
    
    if (Test-Path $sourcePath) {
        $destDir = Split-Path $destPath -Parent
        
        # Criar diretório de destino se não existir
        if (!(Test-Path $destDir)) {
            New-Item -ItemType Directory -Path $destDir -Force | Out-Null
        }
        
        # Remover arquivo/diretório existente
        if (Test-Path $destPath) {
            Remove-Item -Path $destPath -Recurse -Force
        }
        
        # Restaurar arquivo ou diretório
        if (Test-Path $sourcePath -PathType Container) {
            Copy-Item -Path $sourcePath -Destination $destPath -Recurse -Force
        } else {
            Copy-Item -Path $sourcePath -Destination $destPath -Force
        }
        
        Write-Host "  ✓ $item" -ForegroundColor Green
    } else {
        Write-Host "  ⚠ $item (não encontrado no backup)" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "=== RESTAURAÇÃO CONCLUÍDA ===" -ForegroundColor Green
Write-Host ""
Write-Host "PRÓXIMOS PASSOS:" -ForegroundColor Yellow
Write-Host "1. Reinstalar dependências:" -ForegroundColor White
Write-Host "   cd client && npm install" -ForegroundColor Gray
Write-Host "   cd server && npm install" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Reiniciar os servidores:" -ForegroundColor White
Write-Host "   .\start.ps1" -ForegroundColor Gray
Write-Host ""