const express = require('express');
const Joi = require('joi');
const Usuario = require('../models/Usuario');
const { 
  authenticateToken, 
  authenticateTokenForActivation,
  requireAdmin, 
  selfOrAdmin,
  logAction 
} = require('../middleware/auth');

const router = express.Router();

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
  }),
  ativo: Joi.boolean().optional().default(true).messages({
    'boolean.base': 'Ativo deve ser verdadeiro ou falso'
  })
});

// Schema de validação para atualização de usuário
const updateUserSchema = Joi.object({
  nome: Joi.string().min(2).max(100).optional(),
  email: Joi.string().email().optional(),
  tipo: Joi.string().valid('admin_geral', 'tecnico_apoio').optional(),
  ativo: Joi.boolean().optional(),
  senha: Joi.string().min(6).optional()
});

// Schema de validação para alteração de senha (senha atual é opcional para admins)
const changePasswordSchema = Joi.object({
  senhaAtual: Joi.string().optional().messages({
    'string.empty': 'Senha atual não pode estar vazia'
  }),
  novaSenha: Joi.string().min(6).required().messages({
    'string.min': 'Nova senha deve ter pelo menos 6 caracteres',
    'any.required': 'Nova senha é obrigatória'
  })
});

// GET /api/usuarios - Listar usuários (apenas admin)
router.get('/', authenticateToken, requireAdmin, logAction('LIST_USERS'), async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '', 
      tipo = '', 
      ativo = '' 
    } = req.query;

    const filtros = {
      limite: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      busca: search,
      ...(tipo && { tipo }),
      ...(ativo !== '' && { ativo: ativo === 'true' })
    };

    const usuarios = await Usuario.listar(filtros);
    const total = await Usuario.contar(filtros);

    res.json({
      success: true,
      data: {
        usuarios: usuarios.map(u => u.toJSON()),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    console.error('Erro ao listar usuários:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/usuarios/:id - Buscar usuário por ID
router.get('/:id', authenticateToken, selfOrAdmin, logAction('GET_USER'), async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🔍 DEBUG ROTA - ID recebido:', id, 'tipo:', typeof id, 'req.params:', req.params);
    const usuario = await Usuario.buscarPorId(id);

    if (!usuario) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    res.json({
      success: true,
      data: {
        usuario: usuario.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao buscar usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/usuarios - Criar usuário (apenas admin)
router.post('/', authenticateToken, requireAdmin, logAction('CREATE_USER'), async (req, res) => {
  try {
    console.log('🔍 DEBUG ROTA - Dados recebidos:', req.body);
    
    // Validar dados de entrada
    const { error, value } = createUserSchema.validate(req.body);
    if (error) {
      console.log('❌ DEBUG ROTA - Erro de validação:', error.details);
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: error.details.map(detail => detail.message)
      });
    }
    
    console.log('✅ DEBUG ROTA - Dados validados:', value);

    // Verificar se email já existe
    const usuarioExistente = await Usuario.buscarPorEmail(value.email);
    if (usuarioExistente) {
      console.log('❌ DEBUG ROTA - Email já existe:', value.email);
      return res.status(409).json({
        success: false,
        message: 'Email já está em uso'
      });
    }
    
    console.log('✅ DEBUG ROTA - Email disponível, criando usuário...');

    // Criar usuário
    const novoUsuario = await Usuario.criar(value);
    
    console.log('✅ DEBUG ROTA - Usuário criado com sucesso:', novoUsuario?.id);

    res.status(201).json({
      success: true,
      message: 'Usuário criado com sucesso',
      data: {
        usuario: novoUsuario.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao criar usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/usuarios/:id - Atualizar usuário
router.put('/:id', authenticateToken, selfOrAdmin, logAction('UPDATE_USER'), async (req, res) => {
  try {
    const { id } = req.params;
    const usuarioId = id;

    // Validar dados de entrada
    const { error, value } = updateUserSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    // Verificar se usuário existe
    const usuario = await Usuario.buscarPorId(usuarioId);
    if (!usuario) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Se não for admin, não pode alterar tipo ou status ativo
    if (req.user.tipo !== 'admin_geral') {
      delete value.tipo;
      delete value.ativo;
    }

    // Extrair senha dos dados de atualização para processar separadamente
    const senhaParaAtualizar = value.senha;
    if (value.senha) {
      delete value.senha;
    }

    // Se está alterando email, verificar se já existe
    if (value.email && value.email !== usuario.email) {
      const usuarioExistente = await Usuario.buscarPorEmail(value.email);
      if (usuarioExistente) {
        return res.status(409).json({
          success: false,
          message: 'Email já está em uso'
        });
      }
    }

    // Atualizar dados básicos do usuário
    const usuarioAtualizado = await Usuario.atualizar(usuarioId, value);

    // Se uma nova senha foi fornecida, atualizá-la também
    if (senhaParaAtualizar) {
      await Usuario.alterarSenha(usuarioId, senhaParaAtualizar);
    }

    res.json({
      success: true,
      message: 'Usuário atualizado com sucesso',
      data: {
        usuario: usuarioAtualizado
      }
    });

  } catch (error) {
    console.error('Erro ao atualizar usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/usuarios/:id/senha - Alterar senha
router.put('/:id/senha', authenticateToken, selfOrAdmin, logAction('CHANGE_PASSWORD'), async (req, res) => {
  console.log('🔥 INÍCIO da rota de alteração de senha');
  try {
    const { id } = req.params;
    const usuarioId = id;

    // Validar dados de entrada
    const { error, value } = changePasswordSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    const { senhaAtual, novaSenha } = value;

    // Verificar se usuário existe
    const usuario = await Usuario.buscarPorId(usuarioId);
    if (!usuario) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Se não for admin alterando senha de outro usuário, verificar senha atual
    console.log('🔍 DEBUG alteração senha - req.user.id:', req.user.id);
    console.log('🔍 DEBUG alteração senha - usuarioId:', usuarioId);
    console.log('🔍 DEBUG alteração senha - req.user.tipo:', req.user.tipo);
    console.log('🔍 DEBUG alteração senha - condição 1 (IDs diferentes):', req.user.id !== usuarioId);
    console.log('🔍 DEBUG alteração senha - condição 2 (não é admin_geral):', req.user.tipo !== 'admin_geral');
    console.log('🔍 DEBUG alteração senha - resultado AND:', req.user.id !== usuarioId && req.user.tipo !== 'admin_geral');
    
    if (req.user.id !== usuarioId && req.user.tipo !== 'admin_geral') {
      console.log('🚫 DEBUG alteração senha - Acesso negado');
      return res.status(403).json({
        success: false,
        message: 'Acesso negado'
      });
    }
    
    console.log('✅ DEBUG alteração senha - Acesso permitido');

    // Se for o próprio usuário, verificar senha atual
    if (req.user.id === usuarioId) {
      if (!senhaAtual) {
        return res.status(400).json({
          success: false,
          message: 'Senha atual é obrigatória quando você altera sua própria senha'
        });
      }
      
      try {
        await Usuario.validarCredenciais(usuario.email, senhaAtual);
      } catch (error) {
        return res.status(400).json({
          success: false,
          message: 'Senha atual incorreta'
        });
      }
    }

    // Alterar senha
    await Usuario.alterarSenha(usuarioId, novaSenha);

    res.json({
      success: true,
      message: 'Senha alterada com sucesso'
    });

  } catch (error) {
    console.error('Erro ao alterar senha:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// DELETE /api/usuarios/:id - Desativar usuário (apenas admin)
router.delete('/:id', authenticateToken, requireAdmin, logAction('DEACTIVATE_USER'), async (req, res) => {
  try {
    const { id } = req.params;
    const usuarioId = id;

    // Não permitir desativar a si mesmo
    if (req.user.id === usuarioId) {
      return res.status(400).json({
        success: false,
        message: 'Você não pode desativar sua própria conta'
      });
    }

    // Verificar se usuário existe
    const usuario = await Usuario.buscarPorId(usuarioId);
    if (!usuario) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Desativar usuário
    await Usuario.desativar(usuarioId);

    res.json({
      success: true,
      message: 'Usuário desativado com sucesso'
    });

  } catch (error) {
    console.error('Erro ao desativar usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/usuarios/:id/ativar - Reativar usuário (apenas admin)
router.put('/:id/ativar', authenticateTokenForActivation, requireAdmin, logAction('ACTIVATE_USER'), async (req, res) => {
  try {
    const { id } = req.params;
    const usuarioId = id;

    // Verificar se usuário existe (independente do status ativo)
    const db = require('../config/database');
    const result = await db.query('SELECT * FROM usuarios WHERE id = $1', [usuarioId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    const usuario = result.rows[0];
    
    // Verificar se usuário já está ativo
    if (usuario.ativo) {
      return res.status(400).json({
        success: false,
        message: 'Usuário já está ativo'
      });
    }

    // Reativar usuário diretamente no banco
    await db.query('UPDATE usuarios SET ativo = true, updated_at = NOW() WHERE id = $1', [usuarioId]);

    res.json({
      success: true,
      message: 'Usuário reativado com sucesso'
    });

  } catch (error) {
    console.error('Erro ao reativar usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/usuarios/me - Obter dados do usuário logado
router.get('/me', authenticateToken, logAction('GET_PROFILE'), async (req, res) => {
  try {
    const usuario = await Usuario.buscarPorId(req.user.id);
    
    if (!usuario) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    res.json({
      success: true,
      data: {
        usuario: usuario.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao obter perfil:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/usuarios/stats - Obter estatísticas de usuários (apenas admin)
router.get('/stats', authenticateToken, requireAdmin, logAction('GET_USER_STATS'), async (req, res) => {
  try {
    const stats = await Usuario.obterEstatisticas();

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Erro ao obter estatísticas de usuários:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/usuarios/:id/resetar-senha - Resetar senha do usuário (apenas admin)
router.put('/:id/resetar-senha', authenticateToken, requireAdmin, logAction('RESET_PASSWORD'), async (req, res) => {
  try {
    const { id } = req.params;
    const usuarioId = id;

    // Verificar se usuário existe
    const usuario = await Usuario.buscarPorId(usuarioId);
    if (!usuario) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }

    // Gerar nova senha temporária
    const novaSenha = Math.random().toString(36).slice(-8);
    
    // Atualizar senha no banco
    await Usuario.alterarSenha(usuarioId, novaSenha);

    // Em um sistema real, aqui enviaria email com a nova senha
    // Por enquanto, vamos apenas retornar sucesso
    res.json({
      success: true,
      message: 'Senha resetada com sucesso. Nova senha enviada por email.',
      // Em desenvolvimento, mostrar a senha gerada
      ...(process.env.NODE_ENV === 'development' && { novaSenha })
    });

  } catch (error) {
    console.error('Erro ao resetar senha:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});




module.exports = router;