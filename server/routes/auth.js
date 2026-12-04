const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Joi = require('joi');
const Usuario = require('../models/Usuario');
const { query } = require('../config/database');
const { 
  generateToken, 
  generateRefreshToken, 
  authenticateToken, 
  requireAdmin,
  validateRefreshToken,
  logAction 
} = require('../middleware/auth');

const router = express.Router();

// Schema de validação para login
const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Email deve ter um formato válido',
    'any.required': 'Email é obrigatório'
  }),
  senha: Joi.string().min(6).required().messages({
    'string.min': 'Senha deve ter pelo menos 6 caracteres',
    'any.required': 'Senha é obrigatória'
  })
});

// Schema de validação para criação de usuário
const createUserSchema = Joi.object({
  nome: Joi.string().min(2).max(100).required().messages({
    'string.min': 'Nome deve ter pelo menos 2 caracteres',
    'string.max': 'Nome deve ter no máximo 100 caracteres',
    'any.required': 'Nome é obrigatório'
  }),
  email: Joi.string().email().required().messages({
    'string.email': 'Email deve ter um formato válido',
    'any.required': 'Email é obrigatório'
  }),
  senha: Joi.string().min(6).required().messages({
    'string.min': 'Senha deve ter pelo menos 6 caracteres',
    'any.required': 'Senha é obrigatória'
  }),
  tipo: Joi.string().valid('admin_geral', 'tecnico_apoio').required().messages({
    'any.only': 'Tipo deve ser admin_geral ou tecnico_apoio',
    'any.required': 'Tipo é obrigatório'
  })
});

// Rate limiting removido para facilitar desenvolvimento

// POST /api/auth/login - Login do usuário
router.post('/login', logAction('LOGIN'), async (req, res) => {
  try {
    // Validar dados de entrada
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        details: error.details[0].message
      });
    }

    const { email, senha } = value;

    // Buscar usuário por email
    const usuario = await Usuario.buscarPorEmail(email);
    if (!usuario) {
      return res.status(401).json({
        success: false,
        message: 'Credenciais inválidas'
      });
    }

    // Verificar se o usuário está ativo
    if (!usuario.ativo) {
      return res.status(401).json({
        success: false,
        message: 'Usuário inativo. Entre em contato com o administrador.'
      });
    }

    // Verificar senha
    const senhaValida = await Usuario.validarCredenciais(email, senha);
    if (!senhaValida) {
      return res.status(401).json({
        success: false,
        message: 'Credenciais inválidas'
      });
    }

    // Gerar tokens
    const token = generateToken(usuario);
    const refreshToken = generateRefreshToken(usuario);

    // Atualizar último login
    await Usuario.atualizarUltimoLogin(usuario.id);

    res.json({
      success: true,
      message: 'Login realizado com sucesso',
      data: {
        usuario: usuario.toJSON(),
        token,
        refreshToken
      }
    });

  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/auth/refresh - Renovar token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({
        error: 'Refresh token requerido'
      });
    }

    // Verificar refresh token
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
    
    if (decoded.tipo !== 'refresh') {
      return res.status(401).json({
        error: 'Token inválido'
      });
    }

    // Buscar usuário
    const result = await query(
      'SELECT id, nome, email, tipo, ativo FROM usuarios WHERE id = $1 AND ativo = true',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: 'Usuário não encontrado'
      });
    }

    const user = result.rows[0];

    // Gerar novo token
    const newToken = generateToken(user);

    res.json({
      token: newToken
    });

  } catch (error) {
    res.status(401).json({
      error: 'Refresh token inválido'
    });
  }
});

// GET /api/auth/me - Obter dados do usuário logado
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      'SELECT id, nome, email, tipo, created_at FROM usuarios WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Usuário não encontrado'
      });
    }

    res.json({
      user: result.rows[0]
    });

  } catch (error) {
    console.error('Erro ao buscar dados do usuário:', error);
    res.status(500).json({
      error: 'Erro interno do servidor'
    });
  }
});

// POST /api/auth/users - Criar novo usuário (apenas admin)
router.post('/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // Validar dados de entrada
    const { error, value } = createUserSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Dados inválidos',
        details: error.details[0].message
      });
    }

    const { nome, email, senha, tipo } = value;

    // Verificar se email já existe
    const existingUser = await query(
      'SELECT id FROM usuarios WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        error: 'Email já está em uso'
      });
    }

    // Hash da senha
    const senhaHash = await bcrypt.hash(senha, 10);

    // Inserir usuário
    const result = await query(
      'INSERT INTO usuarios (nome, email, senha_hash, tipo) VALUES ($1, $2, $3, $4) RETURNING id, nome, email, tipo, created_at',
      [nome, email, senhaHash, tipo]
    );

    res.status(201).json({
      message: 'Usuário criado com sucesso',
      user: result.rows[0]
    });

  } catch (error) {
    console.error('Erro ao criar usuário:', error);
    res.status(500).json({
      error: 'Erro interno do servidor'
    });
  }
});

// GET /api/auth/users - Listar usuários (apenas admin)
router.get('/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await query(
      'SELECT id, nome, email, tipo, ativo, created_at FROM usuarios ORDER BY nome'
    );

    res.json({
      users: result.rows
    });

  } catch (error) {
    console.error('Erro ao listar usuários:', error);
    res.status(500).json({
      error: 'Erro interno do servidor'
    });
  }
});

// PUT /api/auth/users/:id/toggle - Ativar/desativar usuário (apenas admin)
router.put('/users/:id/toggle', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Não permitir desativar o próprio usuário
    if (id === req.user.id) {
      return res.status(400).json({
        error: 'Não é possível desativar seu próprio usuário'
      });
    }

    const result = await query(
      'UPDATE usuarios SET ativo = NOT ativo WHERE id = $1 RETURNING id, nome, email, tipo, ativo',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Usuário não encontrado'
      });
    }

    res.json({
      message: `Usuário ${result.rows[0].ativo ? 'ativado' : 'desativado'} com sucesso`,
      user: result.rows[0]
    });

  } catch (error) {
    console.error('Erro ao alterar status do usuário:', error);
    res.status(500).json({
      error: 'Erro interno do servidor'
    });
  }
});

module.exports = router;
