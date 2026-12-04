param(
  [Parameter(Mandatory=$true)][string]$ProjectId
)

Write-Host "Autenticando Firebase CLI..." -ForegroundColor Cyan
firebase login

Write-Host "Gerando build do frontend..." -ForegroundColor Cyan
Push-Location client; npm run build; Pop-Location

Write-Host "Atualizando .firebaserc..." -ForegroundColor Cyan
(Get-Content .firebaserc) -replace 'SEU_FIREBASE_PROJECT_ID', $ProjectId | Set-Content .firebaserc

Write-Host "Publicando no Firebase Hosting..." -ForegroundColor Cyan
firebase deploy --only hosting --project $ProjectId

Write-Host "Deploy de Hosting concluído." -ForegroundColor Green

