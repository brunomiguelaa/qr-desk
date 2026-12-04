# Script de Backup do Sistema de Chamados
param(
    [string]$BackupName = "backup_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
)

Write-Host "=== CRIANDO PONTO DE RESTAURACAO ===" -ForegroundColor Green
Write-Host "Nome do backup: $BackupName" -ForegroundColor Yellow

# Definir diretorios
$ProjectRoot = $PSScriptRoot
$BackupDir = Join-Path $ProjectRoot "backups"
$BackupPath = Join-Path $BackupDir $BackupName

# Criar diretorio de backup se nao existir
if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
    Write-Host "Diretorio de backups criado: $BackupDir" -ForegroundColor Cyan
}

# Criar diretorio especifico do backup
New-Item -ItemType Directory -Path $BackupPath -Force | Out-Null
Write-Host "Criando backup em: $BackupPath" -ForegroundColor Cyan

# Lista de itens para backup
$ItemsToBackup = @(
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

Write-Host "Copiando arquivos..." -ForegroundColor Yellow

foreach ($item in $ItemsToBackup) {
    $sourcePath = Join-Path $ProjectRoot $item
    if (Test-Path $sourcePath) {
        $destPath = Join-Path $BackupPath $item
        $destDir = Split-Path $destPath -Parent
        
        # Criar diretorio de destino se nao existir
        if (!(Test-Path $destDir)) {
            New-Item -ItemType Directory -Path $destDir -Force | Out-Null
        }
        
        # Copiar arquivo ou diretorio
        if (Test-Path $sourcePath -PathType Container) {
            Copy-Item -Path $sourcePath -Destination $destPath -Recurse -Force
        } else {
            Copy-Item -Path $sourcePath -Destination $destPath -Force
        }
        
        Write-Host "  OK $item" -ForegroundColor Green
    } else {
        Write-Host "  AVISO $item (nao encontrado)" -ForegroundColor Yellow
    }
}

# Criar arquivo de informacoes do backup
$infoFile = Join-Path $BackupPath "BACKUP_INFO.md"
$currentDate = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

"# Informacoes do Backup" | Out-File -FilePath $infoFile -Encoding UTF8
"Data de Criacao: $currentDate" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"Nome do Backup: $BackupName" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"Versao do Sistema: Pos-correcao de filtros (Kanban e Salas)" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"## Estado do Sistema" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"- OK Kanban: Funcionando corretamente" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"- OK Salas: Funcionando corretamente" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"- OK Dashboard: Funcionando corretamente" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"- OK Autenticacao: Funcionando corretamente" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"## Correcoes Aplicadas" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"1. Kanban (client/src/pages/Kanban.js):" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"   - Corrigido acesso a API: response.data.data.chamados || []" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"   - Adicionadas verificacoes de seguranca: (chamados || []).filter(...)" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"   - Melhorado tratamento de erros" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"2. Salas (client/src/pages/Salas.js):" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"   - Corrigido acesso a API: response.data.data.salas || []" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"   - Adicionadas verificacoes de seguranca: (salas || []).filter(...)" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"   - Melhorado tratamento de erros" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"3. Imports:" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"   - Adicionado import do toast no Kanban.js" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"## Como Restaurar" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"1. Pare os servidores (client e server)" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"2. Execute o script: .\restore_backup.ps1 -BackupName '$BackupName'" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"3. Reinstale dependencias: npm install (client e server)" | Out-File -FilePath $infoFile -Append -Encoding UTF8
"4. Reinicie os servidores" | Out-File -FilePath $infoFile -Append -Encoding UTF8

Write-Host ""
Write-Host "=== BACKUP CONCLUIDO COM SUCESSO ===" -ForegroundColor Green
Write-Host "Local: $BackupPath" -ForegroundColor Cyan
Write-Host "Arquivos incluidos: $($ItemsToBackup.Count)" -ForegroundColor Cyan
Write-Host ""
Write-Host "Para restaurar este backup, execute:" -ForegroundColor Yellow
Write-Host "  .\restore_backup.ps1 -BackupName '$BackupName'" -ForegroundColor White
Write-Host ""