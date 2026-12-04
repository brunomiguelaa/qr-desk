const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
require('dotenv').config();

// Configurar timezone para Brasília
process.env.TZ = 'America/Sao_Paulo';

const { testConnection } = require('./config/database');

const app = express();
const server = http.createServer(app);

// Configuração do Socket.IO
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middlewares de segurança
app.use(helmet({
  contentSecurityPolicy: false, // Desabilitar para desenvolvimento
}));

// Rate limiting removido para facilitar desenvolvimento

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));

// Middleware para parsing JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware para disponibilizar io em todas as rotas
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Servir arquivos estáticos (uploads, QR codes, etc.)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rotas da API
app.use('/api/auth', require('./routes/auth'));
app.use('/api/salas', require('./routes/salas'));
app.use('/api/chamados', require('./routes/chamados'));
app.use('/api/dashboard', require('./routes/dashboard'));

// Rota de health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
  console.error('Erro não tratado:', err);
  res.status(500).json({
    error: 'Erro interno do servidor',
    ...(process.env.NODE_ENV === 'development' && { details: err.message })
  });
});

// Middleware para rotas não encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Rota não encontrada'
  });
});

// Configuração do Socket.IO para tempo real
io.on('connection', (socket) => {
  console.log('🔗 Cliente conectado:', socket.id);

  // Entrar em sala específica (para técnicos)
  socket.on('join-room', (room) => {
    socket.join(room);
    console.log(`👤 Cliente ${socket.id} entrou na sala: ${room}`);
  });

  // Sair de sala específica
  socket.on('leave-room', (room) => {
    socket.leave(room);
    console.log(`👤 Cliente ${socket.id} saiu da sala: ${room}`);
  });

  // Evento de desconexão
  socket.on('disconnect', () => {
    console.log('❌ Cliente desconectado:', socket.id);
  });
});

// Função para emitir eventos em tempo real
const emitToAll = (event, data) => {
  io.emit(event, data);
};

const emitToRoom = (room, event, data) => {
  io.to(room).emit(event, data);
};

// Disponibilizar funções de socket globalmente
global.socketEmit = {
  toAll: emitToAll,
  toRoom: emitToRoom
};

// Inicializar servidor
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Testar conexão com banco de dados
    const dbConnected = await testConnection();
    if (!dbConnected) {
      console.error('❌ Falha ao conectar com banco de dados');
      process.exit(1);
    }

    // Iniciar servidor
    server.listen(PORT, () => {
      console.log('🚀 Servidor iniciado com sucesso!');
      console.log(`📡 Servidor rodando na porta ${PORT}`);
      console.log(`🌐 URL: http://localhost:${PORT}`);
      console.log(`🔗 Socket.IO configurado para: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
      console.log('');
      console.log('📋 Rotas disponíveis:');
      console.log('   🔐 POST /api/auth/login - Login');
      console.log('   👤 GET /api/auth/me - Dados do usuário');
      console.log('   🏫 GET /api/salas - Listar salas');
      console.log('   📞 GET /api/chamados - Listar chamados');
      console.log('   📊 GET /api/dashboard - Dashboard');
      console.log('   ❤️ GET /api/health - Health check');
    });

  } catch (error) {
    console.error('❌ Erro ao iniciar servidor:', error);
    process.exit(1);
  }
};

// Tratamento de sinais para shutdown graceful
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM recebido, encerrando servidor...');
  server.close(() => {
    console.log('✅ Servidor encerrado');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT recebido, encerrando servidor...');
  server.close(() => {
    console.log('✅ Servidor encerrado');
    process.exit(0);
  });
});

// Iniciar servidor
startServer();

module.exports = { app, server, io };