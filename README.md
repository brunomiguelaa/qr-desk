# QRDesk — Gestão de Chamados Técnicos via QR Code

Plataforma web **Service Desk** em tempo real para abertura instantânea de chamados técnicos por ambiente/sala via QR Code, painel operacional em formato Kanban, diagnóstico preventivo de recorrências e indicadores de SLA.

---

## Resumo Executivo

> O **QRDesk** é uma plataforma web de Service Desk desenvolvida para eliminar o atrito na abertura de chamados técnicos em ambientes com múltiplas salas, laboratórios ou escritórios. Por meio de etiquetas com QR Code fixadas em cada local, qualquer colaborador ou solicitante reporta ocorrências em segundos pelo celular — sem precisar de login ou cadastro — enquanto a equipe de TI acompanha as demandas em tempo real em um painel Kanban com alertas sonoros, escalação automática de urgências, gestão de SLA, relatórios exportáveis em CSV e motor de diagnóstico preventivo de falhas recorrentes.

---

## Screenshots

| Abertura Pública via QR Code | Cartaz QR Code Imprimível (A4) |
| :---: | :---: |
| ![Abertura Pública via QR Code](docs/screenshots/chamado-publico.png) | ![Cartaz QR Code Imprimível](docs/screenshots/qrcode-cartaz.png) |

| Painel Kanban em Tempo Real | Dashboard Analítico & Recorrência |
| :---: | :---: |
| ![Painel Kanban em Tempo Real](docs/screenshots/kanban.png) | ![Dashboard Analítico e Recorrência](docs/screenshots/dashboard.png) |

| Gestão de Salas & QR Codes | Relatórios & Exportação CSV |
| :---: | :---: |
| ![Gestão de Salas](docs/screenshots/salas.png) | ![Relatórios e Exportação CSV](docs/screenshots/relatorios.png) |

---

## Como Funciona (Fluxo do Usuário)

O QRDesk separa a experiência em **acesso público sem fricção** (para quem precisa de suporte imediato) e **painel autenticado com controle de permissões (RBAC)** para a operação de TI.

### 1. Perfis de Acesso

| Perfil | Autenticação | Permissões |
| :--- | :---: | :--- |
| **Solicitante (Público)** | Sem login | Escaneia o QR Code da sala (`/chamado/:salaId`) e registra um novo chamado técnico imediatamente. |
| **Técnico de Apoio (`tecnico_apoio`)** | Firebase Auth | Acessa `/kanban`, `/dashboard`, `/salas` e `/relatorios`; assume chamados abertos, finaliza atendimentos atribuídos e acompanha métricas. |
| **Administrador Geral (`admin_geral`)** | Firebase Auth | Todas as permissões do técnico + gerenciamento completo de usuários (`/usuarios`), criação/edição/exclusão de salas e finalização de qualquer chamado. |

### 2. Jornada Ponta a Ponta

1. **Cadastro de Salas e Impressão de Etiquetas (`/salas` e `/qr/:salaId`)**
   - A equipe cadastra os ambientes (número, nome/identificação, descrição e status ativo).
   - Com um clique, o sistema abre a página `/qr/:salaId` com o **cartaz pronto para impressão em A4**, contendo o QR Code vetorial (`QRCodeSVG`) apontando diretamente para o formulário daquela sala.

2. **Abertura de Chamado sem Login (`/chamado/:salaId`)**
   - O solicitante aponta a câmera do celular para o QR Code da sala.
   - A sala já aparece pré-identificada automaticamente. Basta informar nome, título do problema e descrição detalhada.
   - As regras do Cloud Firestore (`firestore.rules`) permitem criação pública validando os campos obrigatórios e forçando `status: "aberto"`.

3. **Triagem e Atendimento em Tempo Real (`/kanban`)**
   - Novos chamados surgem instantaneamente na coluna **Abertos** via listener `onSnapshot` do Cloud Firestore, disparando **notificação visual** e **alerta sonoro sintetizado via Web Audio API** (com tom diferenciado para urgências) e sincronizando múltiplas abas via `BroadcastChannel`.
   - Chamados com prioridade urgente ou abertos há **30 minutos ou mais** recebem destaque visual automático de urgência e sobem ao topo da fila.
   - O técnico clica em **Assumir Chamado** (movendo para **Em Atendimento**) e, ao resolver, seleciona a **categoria de resolução** (ou descrição personalizada) para mover o card para **Finalizados**.

4. **Estatísticas e Diagnóstico Preventivo (`/dashboard`)**
   - Exibe indicadores por período (7, 30, 90 ou 365 dias): chamados abertos, em atendimento, finalizados, tempo médio até assumir, tempo médio de fechamento, taxa de resolução, recorde de fechamento mais rápido/demorado e volume de atendimentos ágeis (≤ 15 min).
   - Apresenta o **Ranking Top 3 de Salas** com mais solicitações e a tabela de **Recorrência & Diagnóstico Preventivo**, que analisa automaticamente a categoria mais frequente em cada sala e sugere ações preventivas (ex.: cabo HDMI, projetor, áudio, notebook ou credenciais).

5. **Relatórios Gerenciais (`/relatorios`)**
   - Permite combinar filtros de data início/fim, sala, técnico responsável, status e prioridade, além de exportar a listagem filtrada em **CSV (UTF-8 com BOM)** pronto para Excel/Google Sheets.

6. **Gestão da Equipe (`/usuarios`)**
   - Exclusiva para `admin_geral`: busca por nome/e-mail, filtro por perfil, ativação/desativação rápida de contas e edição de permissões.

---

## Tecnologias e Arquitetura

### Arquitetura Principal (Serverless — Firebase Spark Plan)

A aplicação principal opera em arquitetura **100% Serverless**, projetada para rodar com custo zero no plano gratuito do Firebase:

- **Frontend:** React 18, React Router v6, Tailwind CSS (paleta SaaS Slate & Indigo), `qrcode.react`, `date-fns`, `react-hot-toast`.
- **Autenticação & RBAC:** Firebase Authentication (persistência local) combinado com perfis na coleção `usuarios` do Firestore e validação server-side em `firestore.rules`.
- **Banco de Dados & Tempo Real:** Cloud Firestore com listeners `onSnapshot`, cache offline via IndexedDB (`enableIndexedDbPersistence`) para economia de leituras e cache em memória de salas.
- **Notificações & Sincronização:** Web Audio API para alertas sonoros sem dependência de arquivos de mídia externos + `BroadcastChannel` para sincronização entre abas.
- **Hospedagem:** Firebase Hosting com rewrites para SPA e cabeçalhos de cache otimizados (`firebase.json`).

### Módulo Backend Opcional (`server/`)

O repositório também preserva uma camada alternativa de API REST + WebSocket em **Node.js, Express, PostgreSQL, JWT e Socket.IO** (`server/`), com scripts SQL de schema, triggers automáticos de tempo de resposta/histórico e Dockerfile pronto para deploy em contêiner/Cloud Run, caso se deseje operar em infraestrutura própria.

### Estrutura de Pastas

```text
QRDesk/
├── client/                     # Frontend React (SPA)
│   ├── public/                 # index.html, manifest.json, favicon.svg
│   ├── src/
│   │   ├── components/         # BrandLogo, Layout, ChamadoCard, ChamadoModal, ProtectedRoute
│   │   ├── contexts/           # AuthContext, SocketContext (onSnapshot), NotificationContext
│   │   ├── pages/              # Login, Kanban, Dashboard, Salas, Usuarios, Relatorios, ChamadoPublico, QRCodePage
│   │   ├── services/           # firebase.js, firestoreService.js, api.js
│   │   └── utils/              # Utilitários de data/hora
│   └── .env.example
├── server/                     # Backend opcional (Express + PostgreSQL + Socket.IO)
│   ├── config/                 # Conexão PostgreSQL
│   ├── database/               # schema.sql e migrações
│   ├── middleware/             # Autenticação JWT e tratamento de erros
│   ├── models/                 # Modelos de dados
│   ├── routes/                 # Endpoints REST
│   ├── scripts/                # setup-database.sql, initDatabase.js, backup-database.js
│   └── .env.example
├── scripts/                    # Scripts de deploy (Firebase Hosting / Cloud Run)
├── firestore.rules             # Regras de segurança RBAC do Firestore
├── firestore.indexes.json      # Índices compostos do Firestore
├── firebase.json               # Configuração de Hosting e Firestore
├── .env.example                # Estrutura completa de variáveis de ambiente
└── README.md
```

---

## Como Rodar Localmente

### Pré-requisitos

- **Node.js 18+** e **npm 8+**
- Uma conta gratuita no [Firebase Console](https://console.firebase.google.com/) com **Authentication (E-mail/Senha)** e **Cloud Firestore** habilitados.

### 1. Clonar e instalar dependências

```bash
git clone https://github.com/<seu-usuario>/QRDesk.git
cd QRDesk/client
npm install
```

### 2. Configurar variáveis de ambiente

Copie o arquivo de exemplo na pasta `client/`:

```bash
cp .env.example .env
```

Preencha `client/.env` com as credenciais do seu aplicativo Web no Firebase:

```env
REACT_APP_NAME=QRDesk
REACT_APP_VERSION=1.0.0
REACT_APP_QR_BASE_URL=http://localhost:3000

REACT_APP_FIREBASE_API_KEY=sua_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=seu-projeto
REACT_APP_FIREBASE_STORAGE_BUCKET=seu-projeto.firebasestorage.app
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=seu_sender_id
REACT_APP_FIREBASE_APP_ID=seu_app_id
REACT_APP_FIREBASE_MEASUREMENT_ID=seu_measurement_id
```

> **Segurança:** Os arquivos `.env` estão listados no `.gitignore` e nunca devem ser versionados no repositório.

### 3. Configurar o primeiro Administrador no Firebase

1. No **Firebase Console** → **Authentication** → **Users** → **Add user**, crie um usuário (ex.: `admin@admin` ou `admin@qrdesk.app`) e copie o **User UID** gerado.
2. Em **Firestore Database**, crie a coleção `usuarios` e adicione um documento com o **ID igual ao UID** copiado:
   ```json
   {
     "nome": "Administrador Demo",
     "email": "admin@admin",
     "tipo": "admin_geral",
     "ativo": true
   }
   ```
3. Publique as regras de segurança do arquivo `firestore.rules` (consulte também [DEPLOY_FIREBASE.md](./DEPLOY_FIREBASE.md)).

### 4. Iniciar a aplicação

```bash
cd client
npm start
```

Acesse `http://localhost:3000` no navegador.

> **Modo Demo (sem configurar Firebase):** na própria tela de login existe o botão **"Entrar em Modo Demo (Sem Login)"**, que carrega salas, usuários e chamados fictícios interativos no navegador (com sincronização entre abas ao testar a abertura de chamado via QR Code em `/chamado/demo-101`).

---

## Deploy em Produção (Firebase Hosting)

1. Atualize o ID do seu projeto em `.firebaserc`.
2. Gere o build e publique Hosting + regras do Firestore:

```bash
cd client && npm run build && cd ..
firebase deploy --only firestore:rules,firestore:indexes,hosting
```

---

## Licença

Este projeto está licenciado sob a licença **MIT**. Consulte o arquivo `package.json` para mais detalhes.
