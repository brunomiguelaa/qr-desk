Write-Host "Gerando build do frontend..." -ForegroundColor Cyan
Push-Location client; npm run build; Pop-Location

Write-Host "Iniciando backend em produção..." -ForegroundColor Cyan
$env:NODE_ENV = "production"
Push-Location server; node server.js; Pop-Location

