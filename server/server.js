const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const path = require('path');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

// Importar rotas
const authRoutes = require('./routes/auth');
const usuariosRoutes = require('./routes/usuarios');
const salasRoutes = require('./routes/salas');
const chamadosRoutes = require('./routes/chamados');
const dashboardRoutes = require('./routes/dashboard');

// Importar serviços
const escalacaoService = require('./services/escalacaoService');

// Importar middleware de erro
const errorHandler = require('./middleware/errorHandler');

const app = express();
const server = http.createServer(app);

// Configurar Socket.IO
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  },
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000
});

// Middleware de segurança
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-eval'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "ws:", "wss:"]
    }
  }
}));

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting removido para facilitar desenvolvimento

// Middleware de compressão
app.use(compression());

// Middleware de logging
app.use(morgan('combined'));

// Middleware para parsing de JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware para servir arquivos estáticos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Configurar Socket.IO global para uso nas rotas
global.socketEmit = {
  // Emitir para todos os usuários conectados
  toAll: (event, data) => {
    io.emit(event, data);
  },
  
  // Emitir para uma sala específica
  toRoom: (room, event, data) => {
    io.to(room).emit(event, data);
  },
  
  // Emitir para um usuário específico
  toUser: (userId, event, data) => {
    io.to(`user_${userId}`).emit(event, data);
  },
  
  // Emitir para todos os administradores
  toAdmins: (event, data) => {
    io.to('admins').emit(event, data);
  },
  
  // Emitir para usuários acompanhando um chamado específico
  toChamado: (chamadoId, event, data) => {
    io.to(`chamado_${chamadoId}`).emit(event, data);
  },
  
  // Emitir para usuários em uma sala física específica
  toSalaFisica: (salaId, event, data) => {
    io.to(`room_${salaId}`).emit(event, data);
  },
  
  // Notificações específicas do sistema
  notificarNovoChamado: (chamado) => {
    console.log('🔔 EXECUTANDO notificarNovoChamado para chamado:', chamado.id);
    console.log('📊 Salas conectadas:', Array.from(io.sockets.adapter.rooms.keys()));
    console.log('👥 Usuários conectados:', io.sockets.sockets.size);
    
    // Notificar TODOS os usuários sobre novo chamado
    const chamadoData = chamado.toJSON();
    const payload = {
      id: chamadoData.id,
      numero: chamadoData.numero,
      titulo: chamadoData.titulo,
      prioridade: chamadoData.prioridade,
      sala: chamadoData.sala,
      usuario: chamadoData.usuario,
      timestamp: new Date()
    };
    
    console.log('📢 Emitindo evento "novoChamado" para TODOS os usuários');
    console.log('📦 Payload:', payload);
    io.emit('novoChamado', payload);
    
    // Também notificar especificamente a sala de admins
    console.log('📢 Emitindo evento "novoChamado" para sala "admins"');
    io.to('admins').emit('novoChamado', payload);
    
    // Notificar usuários na sala física onde foi criado o chamado
    if (chamado.salaId) {
      const roomName = `room_${chamado.salaId}`;
      console.log(`📢 Emitindo evento "chamado_sala" para sala "${roomName}"`);
      io.to(roomName).emit('chamado_sala', {
        tipo: 'novo',
        chamado: chamado
      });
    }
    
    console.log('✅ notificarNovoChamado concluída');
  },
  
  notificarAtualizacaoChamado: (chamado, tipoAtualizacao) => {
    // Notificar usuários acompanhando o chamado
    io.to(`chamado_${chamado.id}`).emit('chamadoAtualizado', {
      chamado: chamado,
      tipo: tipoAtualizacao,
      timestamp: new Date()
    });
    
    // Notificar o usuário que criou o chamado
    if (chamado.usuarioId) {
      io.to(`user_${chamado.usuarioId}`).emit('meu_chamado_atualizado', {
        chamado: chamado,
        tipo: tipoAtualizacao
      });
    }
    
    // Notificar administradores sobre mudanças importantes
    if (['assumido', 'finalizado', 'reaberto', 'prioridade_alterada'].includes(tipoAtualizacao)) {
      io.to('admins').emit('chamado_status_mudou', {
        chamado: chamado,
        tipo: tipoAtualizacao
      });
    }
  },
  
  notificarChamadoUrgente: (chamado) => {
    console.log('🚨 EXECUTANDO notificarChamadoUrgente para chamado:', chamado.id);
    console.log('👥 Usuários conectados:', io.sockets.sockets.size);
    
    // Notificação especial para chamados urgentes
    const chamadoData = chamado.toJSON();
    const payload = {
      id: chamadoData.id,
      numero: chamadoData.numero,
      titulo: chamadoData.titulo,
      sala: chamadoData.sala,
      usuario: chamadoData.usuario,
      timestamp: new Date()
    };
    
    console.log('📢 Emitindo evento "chamadoUrgente" para TODOS os usuários');
    console.log('📦 Payload:', payload);
    io.emit('chamadoUrgente', payload);
    console.log('✅ notificarChamadoUrgente concluída');
  }
};

// Socket.IO - Gerenciamento de conexões
io.on('connection', (socket) => {
  console.log('Usuário conectado:', socket.id);

  // Autenticação do usuário via socket
  socket.on('authenticate', (data) => {
    if (data.userId && data.token) {
      socket.userId = data.userId;
      socket.userRole = data.role;
      socket.join(`user_${data.userId}`);
      
      // Administradores e técnicos entram em sala especial para notificações globais
      if (data.role === 'admin_geral' || data.role === 'tecnico_apoio' || data.role === 'admin') {
        socket.join('admins');
        console.log(`Usuário ${data.userId} (${data.role}) adicionado à sala 'admins'`);
      }
      
      console.log(`Usuário ${data.userId} (${data.role}) autenticado no socket ${socket.id}`);
      socket.emit('authenticated', { success: true });
    } else {
      socket.emit('authentication_error', { message: 'Token inválido' });
    }
  });

  // Entrar em sala específica (para notificações por sala física)
  socket.on('join-room', (roomId) => {
    socket.join(`room_${roomId}`);
    console.log(`Socket ${socket.id} entrou na sala room_${roomId}`);
  });

  // Sair de sala específica
  socket.on('leave-room', (roomId) => {
    socket.leave(`room_${roomId}`);
    console.log(`Socket ${socket.id} saiu da sala room_${roomId}`);
  });

  // Entrar em sala de chamado específico (para acompanhar atualizações)
  socket.on('join-chamado', (chamadoId) => {
    socket.join(`chamado_${chamadoId}`);
    console.log(`Socket ${socket.id} está acompanhando chamado ${chamadoId}`);
  });

  // Sair de sala de chamado específico
  socket.on('leave-chamado', (chamadoId) => {
    socket.leave(`chamado_${chamadoId}`);
    console.log(`Socket ${socket.id} parou de acompanhar chamado ${chamadoId}`);
  });

  // Notificar que usuário está digitando (para chat em tempo real)
  socket.on('typing', (data) => {
    socket.to(`chamado_${data.chamadoId}`).emit('user_typing', {
      userId: socket.userId,
      userName: data.userName,
      chamadoId: data.chamadoId
    });
  });

  // Parar de digitar
  socket.on('stop_typing', (data) => {
    socket.to(`chamado_${data.chamadoId}`).emit('user_stop_typing', {
      userId: socket.userId,
      chamadoId: data.chamadoId
    });
  });

  // Ping para manter conexão ativa
  socket.on('ping', () => {
    socket.emit('pong');
  });

  // Desconexão
  socket.on('disconnect', () => {
    console.log('Usuário desconectado:', socket.id);
  });
});

// Rotas da API
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/salas', salasRoutes);
app.use('/api/chamados', chamadosRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Rota de health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Servidor funcionando corretamente',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    escalacao_service: escalacaoService.getStatus()
  });
});

// Rotas para gerenciar escalação automática
app.get('/api/escalacao/status', (req, res) => {
  res.json({
    success: true,
    data: escalacaoService.getStatus()
  });
});

app.post('/api/escalacao/executar', (req, res) => {
  escalacaoService.executarManual();
  res.json({
    success: true,
    message: 'Escalação manual executada'
  });
});

// Rota para servir o frontend em produção
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build/index.html'));
  });
}

// Middleware de tratamento de erros (deve ser o último)
app.use(errorHandler);

// Middleware para rotas não encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Rota não encontrada'
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`Ambiente: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Socket.IO configurado para: ${process.env.CLIENT_URL || 'http://localhost:3000'}`);
  
  // Iniciar serviço de escalação automática
  escalacaoService.iniciar();
});

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
  console.error('Erro não capturado:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Promise rejeitada não tratada:', reason);
  process.exit(1);
});

module.exports = { app, server, io };