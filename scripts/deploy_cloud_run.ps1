param(
  [Parameter(Mandatory=$true)][string]$ProjectId,
  [string]$Region = "us-central1",
  [string]$Service = "qrdesk-backend",
  [string]$Image = ""
)

if ($Image -eq "") {
  $Image = "gcr.io/$ProjectId/$Service:latest"
}

Write-Host "Autenticando gcloud..." -ForegroundColor Cyan
gcloud auth login
gcloud config set project $ProjectId
gcloud config set run/region $Region

Write-Host "Construindo imagem via Cloud Build..." -ForegroundColor Cyan
gcloud builds submit --tag $Image server

Write-Host "Publicando no Cloud Run..." -ForegroundColor Cyan
gcloud run deploy $Service `
  --image $Image `
  --platform managed `
  --allow-unauthenticated `
  --set-env-vars "NODE_ENV=production" `
  --set-env-vars "PORT=8080" `
  --set-env-vars "JWT_SECRET=$env:JWT_SECRET" `
  --set-env-vars "DB_HOST=$env:DB_HOST" `
  --set-env-vars "DB_PORT=$env:DB_PORT" `
  --set-env-vars "DB_NAME=$env:DB_NAME" `
  --set-env-vars "DB_USER=$env:DB_USER" `
  --set-env-vars "DB_PASSWORD=$env:DB_PASSWORD" `
  --set-env-vars "DB_USE_SOCKET=$env:DB_USE_SOCKET" `
  --set-env-vars "DB_INSTANCE_CONNECTION_NAME=$env:DB_INSTANCE_CONNECTION_NAME" `
  --set-env-vars "FRONTEND_URL=https://$ProjectId.web.app" `
  --set-env-vars "CLIENT_URL=https://$ProjectId.web.app"

Write-Host "Pronto. Atualize firebase.json com o serviceId '$Service' e region '$Region' se necessário." -ForegroundColor Green

