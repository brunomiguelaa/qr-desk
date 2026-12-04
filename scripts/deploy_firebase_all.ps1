param(
  [string]$ProjectId = ""
)

function Require-Cmd($cmd) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    Write-Error "Comando '$cmd' não encontrado. Instale antes de continuar."
    exit 1
  }
}

Require-Cmd firebase
Require-Cmd npm

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   DEPLOY SERVERLESS FIREBASE (PLANO GRATUITO SPARK)      " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

if ([string]::IsNullOrWhiteSpace($ProjectId)) {
  $ProjectId = Read-Host "Informe o Project ID do Firebase (ex: seu-projeto-qrdesk)"
}

Write-Host "`n1. Gerando build de produção do React SPA..." -ForegroundColor Yellow
Push-Location client
npm run build
if ($LASTEXITCODE -ne 0) {
  Write-Error "Erro ao gerar o build do frontend."
  Pop-Location
  exit 1
}
Pop-Location

Write-Host "`n2. Publicando Firestore Rules, Indexes e Hosting no Firebase..." -ForegroundColor Yellow
firebase deploy --only firestore:rules,firestore:indexes,hosting --project $ProjectId

if ($LASTEXITCODE -eq 0) {
  Write-Host "`n==========================================================" -ForegroundColor Green
  Write-Host "✅ DEPLOY CONCLUÍDO COM SUCESSO!" -ForegroundColor Green
  Write-Host "Seu sistema está no ar em: https://$ProjectId.web.app" -ForegroundColor Green
  Write-Host "Operando 100% no Plano Gratuito (Spark) sem custos de servidor." -ForegroundColor Green
  Write-Host "==========================================================" -ForegroundColor Green
} else {
  Write-Error "Falha ao realizar deploy no Firebase."
}
