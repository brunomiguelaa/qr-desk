# QRDesk — Frontend

Interface web responsiva do **QRDesk**, construída em React 18 e Tailwind CSS com paleta SaaS Slate & Indigo (`#4F46E5`), integrada ao Firebase Authentication e Cloud Firestore em tempo real.

## Principais Módulos

- **Abertura Pública via QR Code (`/chamado/:salaId`)**: formulário leve sem login para registro imediato de solicitações.
- **Cartaz QR Code Imprimível (`/qr/:salaId`)**: geração automática em SVG pronta para impressão em folha A4.
- **Painel Kanban (`/kanban`)**: acompanhamento em tempo real nas colunas *Abertos*, *Em Atendimento* e *Finalizados*, com alertas sonoros e visuais.
- **Estatísticas e Recorrência (`/dashboard`)**: KPIs de tempo médio de atendimento, ranking de salas e diagnóstico preventivo.
- **Relatórios (`/relatorios`)**: filtros combinados e exportação direta para CSV.
- **Gestão de Salas (`/salas`) e Usuários (`/usuarios`)**: CRUD completo com controle de permissões (RBAC).

## Execução Local

```bash
npm install
cp .env.example .env
# Preencha as credenciais do seu projeto Firebase em client/.env
npm start
```

Para instruções completas de arquitetura, variáveis de ambiente e deploy, consulte o [README principal](../README.md).
