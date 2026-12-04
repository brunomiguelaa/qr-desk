# QRDesk — Deploy no Firebase (Plano Gratuito Spark)

Este guia explica como rodar e publicar o **QRDesk** no **Firebase Spark Plan**, operando de forma 100% Serverless, sem necessidade de servidores pagos (Cloud Run / VPS) e sem bancos SQL pagos.

---

## 1. Arquitetura do Sistema

- **Frontend**: React SPA hospedado no **Firebase Hosting**.
- **Autenticação**: **Firebase Authentication** (Apenas Administradores e Técnicos fazem login).
- **Banco de Dados**: **Cloud Firestore** em tempo real com regras de segurança ativas (`firestore.rules`).
- **Acesso Público**: Colaboradores e solicitantes abrem chamados via QR Code livremente, sem login.
- **Sincronização em Tempo Real**: `onSnapshot` do Firestore com alertas sonoros automáticos.

---

## 2. Pré-requisitos

1. **Node.js 18+** instalado.
2. **Firebase CLI** instalado globalmente:
   ```bash
   npm install -g firebase-tools
   ```
3. Fazer login no Firebase CLI:
   ```bash
   firebase login
   ```

---

## 3. Configurar o Primeiro Usuário Administrador

Como o registro público de administradores é bloqueado por segurança:

1. Acesse o [Firebase Console](https://console.firebase.google.com/) no seu projeto configurado em `.firebaserc`.
2. Vá em **Authentication** > **Users** > **Add user**:
   - Insira o e-mail (ex: `admin@admin` ou `admin@qrdesk.app`) e defina uma senha segura.
   - Copie o **User UID** gerado (ex: `AbC123XyZ456...`).
3. Vá em **Firestore Database** > Coleção `usuarios`:
   - Clique em **Adicionar documento**.
   - Defina o **ID do Documento** com o **User UID** copiado acima.
   - Adicione os campos:
     - `nome`: `"Administrador Principal"` (string)
     - `email`: `"admin@admin"` (string)
     - `tipo`: `"admin_geral"` (string)
     - `ativo`: `true` (boolean)

---

## 4. Como Executar Localmente

No terminal, execute:
```powershell
cd client
npm start
```
O sistema abrirá em `http://localhost:3000`.

---

## 5. Como Fazer o Deploy de Produção

Execute o script de automação no PowerShell:
```powershell
.\scripts\deploy_firebase_all.ps1
```

Ou execute manualmente os comandos:
```powershell
# 1. Compilar o frontend
cd client
npm run build
cd ..

# 2. Publicar regras do Firestore e o Hosting
firebase deploy --only firestore:rules,firestore:indexes,hosting
```

Seu sistema estará acessível em:
`https://<seu-projeto-firebase-id>.web.app`

---

## 6. Limites do Plano Gratuito (Spark)

O sistema foi modelado para ficar bem abaixo dos limites diários do plano Spark:
- **Leituras Firestore**: 50.000 / dia
- **Gravações Firestore**: 20.000 / dia
- **Armazenamento**: 1 GB
- **Transferência Hosting**: 10 GB / mês
- **Autenticação**: Ilimitada para e-mail/senha
