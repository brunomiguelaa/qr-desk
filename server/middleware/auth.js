const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');

// Middleware para verificar token JWT
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      success: false,
      message: 'Token de acesso requerido',
      code: 'NO_TOKEN' 
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const usuario = await Usuario.buscarPorId(decoded.id);
    
    if (!usuario || !usuario.ativo) {
      return res.status(401).json({ 
        success: false,
        message: 'Usuário não encontrado ou inativo',
        code: 'USER_NOT_FOUND' 
      });
    }

    req.user = usuario.toJSON();
    req.usuario = usuario; // Para compatibilidade
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false,
        message: 'Token expirado',
        code: 'TOKEN_EXPIRED' 
      });
    }
    
    return res.status(403).json({ 
      success: false,
      message: 'Token inválido',
      code: 'INVALID_TOKEN' 
    });
  }
};

// Middleware especial para ativação que não verifica se o usuário está ativo
const authenticateTokenForActivation = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      success: false,
      message: 'Token de acesso requerido',
      code: 'NO_TOKEN' 
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Buscar usuário independente do status ativo
    const db = require('../config/database');
    const result = await db.query('SELECT * FROM usuarios WHERE id = $1', [decoded.id]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({ 
        success: false,
        message: 'Usuário não encontrado',
        code: 'USER_NOT_FOUND' 
      });
    }

    const usuario = result.rows[0];
    req.user = {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      tipo: usuario.tipo,
      ativo: usuario.ativo
    };
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false,
        message: 'Token expirado',
        code: 'TOKEN_EXPIRED' 
      });
    }
    
    return res.status(403).json({ 
      success: false,
      message: 'Token inválido',
      code: 'INVALID_TOKEN' 
    });
  }
};

// Middleware para verificar se o usuário é admin
const requireAdmin = (req, res, next) => {
  if (req.user.tipo !== 'admin_geral') {
    return res.status(403).json({ 
      success: false,
      message: 'Acesso negado. Apenas administradores.' 
    });
  }
  next();
};

// Middleware para verificar se o usuário é técnico ou admin
const requireTecnicoOrAdmin = (req, res, next) => {
  if (req.user.tipo !== 'tecnico_apoio' && req.user.tipo !== 'admin_geral') {
    return res.status(403).json({ 
      success: false,
      message: 'Acesso negado. Apenas técnicos ou administradores.' 
    });
  }
  next();
};

// Middleware para verificar se é o próprio usuário ou administrador
const selfOrAdmin = (req, res, next) => {
  const userId = req.params.id; // UUID, não parseInt
  
  // Permitir se for o próprio usuário
  if (req.user.id === userId) {
    return next();
  }
  
  // Permitir se for admin_geral
  if (req.user.tipo === 'admin_geral') {
    return next();
  }
  
  // Caso contrário, negar acesso
  return res.status(403).json({ 
    success: false,
    message: 'Acesso negado. Você só pode acessar seus próprios dados.' 
  });
};

// Middleware para validar refresh token
const validateRefreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(401).json({ 
        success: false,
        message: 'Refresh token requerido' 
      });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const usuario = await Usuario.buscarPorId(decoded.id);
    
    if (!usuario || !usuario.ativo) {
      return res.status(401).json({ 
        success: false,
        message: 'Refresh token inválido ou usuário inativo' 
      });
    }

    req.user = usuario.toJSON();
    req.usuario = usuario;
    next();
  } catch (error) {
    console.error('Erro na validação do refresh token:', error);
    return res.status(401).json({ 
      success: false,
      message: 'Refresh token inválido' 
    });
  }
};

// Rate limiting removido para facilitar desenvolvimento

// Middleware para log de ações
const logAction = (action) => {
  return (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      console.log(`[${new Date().toISOString()}] ${action} - Usuário: ${req.user?.nome || 'Anônimo'} (${req.user?.id || 'N/A'}) - IP: ${req.ip} - Status: ${res.statusCode}`);
      originalSend.call(this, data);
    };
    
    next();
  };
};

// Middleware para tratamento de erros
const errorHandler = (err, req, res, next) => {
  console.error('Erro na aplicação:', err);

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Token inválido'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expirado'
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'Dados duplicados'
    });
  }

  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' 
      ? 'Erro interno do servidor' 
      : err.message
  });
};

// Função para gerar token JWT
const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email, 
      tipo: user.tipo 
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
};

// Função para gerar refresh token
const generateRefreshToken = (user) => {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email 
    },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
};

module.exports = {
  authenticateToken,
  authenticateTokenForActivation,
  requireAdmin,
  requireTecnicoOrAdmin,
  selfOrAdmin,
  validateRefreshToken,
  logAction,
  errorHandler,
  generateToken,
  generateRefreshToken
};