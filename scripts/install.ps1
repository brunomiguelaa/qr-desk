param(
  [switch]$WithBuild
)

Write-Host "Instalando dependências..." -ForegroundColor Cyan
npm install
Push-Location server; npm install; Pop-Location
Push-Location client; npm install; Pop-Location

if (!(Test-Path -Path "server/.env")) {
  if (Test-Path -Path "server/.env.example") {
    Copy-Item "server/.env.example" "server/.env"
    Write-Host "Criado server/.env a partir de .env.example" -ForegroundColor Green
  } else {
    Write-Host "Atenção: server/.env.example não encontrado" -ForegroundColor Yellow
  }
}

if ($WithBuild) {
  Write-Host "Gerando build do frontend..." -ForegroundColor Cyan
  Push-Location client; npm run build; Pop-Location
}

Write-Host "Concluído." -ForegroundColor Green

