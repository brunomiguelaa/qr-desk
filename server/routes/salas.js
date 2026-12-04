const express = require('express');
const Joi = require('joi');
const Sala = require('../models/Sala');
const { 
  authenticateToken, 
  requireAdmin, 
  requireTecnicoOrAdmin,
  logAction 
} = require('../middleware/auth');

const router = express.Router();

// Schema de validação para criação de sala
const createSalaSchema = Joi.object({
  numero: Joi.string().min(1).max(20).required().messages({
    'string.min': 'Número da sala deve ter pelo menos 1 caractere',
    'string.max': 'Número da sala deve ter no máximo 20 caracteres',
    'any.required': 'Número da sala é obrigatório'
  }),
  nome: Joi.string().min(1).max(100).required().messages({
    'string.min': 'Nome da sala deve ter pelo menos 1 caractere',
    'string.max': 'Nome da sala deve ter no máximo 100 caracteres',
    'any.required': 'Nome da sala é obrigatório'
  }),
  descricao: Joi.string().max(255).optional().allow('').messages({
    'string.max': 'Descrição deve ter no máximo 255 caracteres'
  }),
  ativo: Joi.boolean().optional().default(true),
  andar: Joi.string().min(1).max(10).optional().default('1').messages({
    'string.min': 'Andar deve ter pelo menos 1 caractere',
    'string.max': 'Andar deve ter no máximo 10 caracteres'
  }),
  bloco: Joi.string().min(1).max(10).optional().default('A').messages({
    'string.min': 'Bloco deve ter pelo menos 1 caractere',
    'string.max': 'Bloco deve ter no máximo 10 caracteres'
  })
});

// Schema de validação para atualização de sala
const updateSalaSchema = Joi.object({
  numero: Joi.string().min(1).max(20).optional(),
  nome: Joi.string().min(1).max(100).optional(),
  andar: Joi.string().min(1).max(10).optional(),
  bloco: Joi.string().min(1).max(10).optional(),
  descricao: Joi.string().max(255).optional().allow(''),
  ativo: Joi.boolean().optional()
});

// GET /api/salas/publico/numero/:numero - Buscar sala por número (rota pública)
router.get('/publico/numero/:numero', async (req, res) => {
  try {
    const { numero } = req.params;
    const sala = await Sala.buscarPorNumero(numero);

    if (!sala) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada'
      });
    }

    // Retornar apenas informações básicas da sala para uso público
    res.json({
      success: true,
      data: {
        id: sala.id,
        numero: sala.numero,
        nome: sala.nome,
        andar: sala.andar,
        bloco: sala.bloco,
        descricao: sala.descricao
      }
    });

  } catch (error) {
    console.error('Erro ao buscar sala por número (público):', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/salas/publico/id/:id - Buscar sala por ID (rota pública)
router.get('/publico/id/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const sala = await Sala.buscarPorId(id);

    if (!sala) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada'
      });
    }

    // Retornar apenas informações básicas da sala para uso público
    res.json({
      success: true,
      data: {
        id: sala.id,
        numero: sala.numero,
        nome: sala.nome,
        andar: sala.andar,
        bloco: sala.bloco,
        descricao: sala.descricao
      }
    });

  } catch (error) {
    console.error('Erro ao buscar sala por ID (público):', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/salas - Listar salas
router.get('/', authenticateToken, logAction('LIST_ROOMS'), async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '', 
      andar = '', 
      bloco = '',
      ativo = '' 
    } = req.query;

    const filtros = {
      limite: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      busca: search,
      ...(andar && { andar }),
      ...(bloco && { bloco }),
      ...(ativo !== '' && { ativo: ativo === 'true' })
    };

    const salas = await Sala.listar(filtros);
    const total = await Sala.contar(filtros);

    res.json({
      success: true,
      data: {
        salas: salas.map(s => s.toJSON()),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    console.error('Erro ao listar salas:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/salas/count - Contar salas
router.get('/count', authenticateToken, logAction('COUNT_ROOMS'), async (req, res) => {
  try {
    const { 
      search = '', 
      andar = '', 
      bloco = '',
      ativo = '' 
    } = req.query;

    const filtros = {
      busca: search,
      ...(andar && { andar }),
      ...(bloco && { bloco }),
      ...(ativo !== '' && { ativo: ativo === 'true' })
    };

    const total = await Sala.contar(filtros);

    res.json({
      success: true,
      data: {
        total
      }
    });

  } catch (error) {
    console.error('Erro ao contar salas:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/salas/filtros - Obter opções de filtros (andares e blocos únicos)
router.get('/filtros', authenticateToken, logAction('GET_ROOM_FILTERS'), async (req, res) => {
  try {
    const andares = await Sala.listarAndaresUnicos();
    const blocos = await Sala.listarBlocosUnicos();

    res.json({
      success: true,
      data: {
        andares,
        blocos
      }
    });

  } catch (error) {
    console.error('Erro ao obter filtros de salas:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/salas/stats/geral - Obter estatísticas gerais de salas (apenas admin)
router.get('/stats/geral', authenticateToken, requireAdmin, logAction('GET_ROOMS_STATS'), async (req, res) => {
  try {
    const stats = await Sala.obterEstatisticasGerais();

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Erro ao obter estatísticas gerais de salas:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/salas/:id - Buscar sala por ID
router.get('/:id', authenticateToken, logAction('GET_ROOM'), async (req, res) => {
  try {
    const { id } = req.params;
    const sala = await Sala.buscarPorId(id);

    if (!sala) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada'
      });
    }

    res.json({
      success: true,
      data: {
        sala: sala.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao buscar sala:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/salas/numero/:numero - Buscar sala por número
router.get('/numero/:numero', authenticateToken, logAction('GET_ROOM_BY_NUMBER'), async (req, res) => {
  try {
    const { numero } = req.params;
    const sala = await Sala.buscarPorNumero(numero);

    if (!sala) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada'
      });
    }

    res.json({
      success: true,
      data: {
        sala: sala.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao buscar sala por número:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/salas/qr/:qrCode - Buscar sala por QR Code
router.get('/qr/:qrCode', authenticateToken, logAction('GET_ROOM_BY_QR'), async (req, res) => {
  try {
    const { qrCode } = req.params;
    const sala = await Sala.buscarPorQRCode(qrCode);

    if (!sala) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada'
      });
    }

    res.json({
      success: true,
      data: {
        sala: sala.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao buscar sala por QR Code:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/salas - Criar sala (apenas admin)
router.post('/', authenticateToken, requireAdmin, logAction('CREATE_ROOM'), async (req, res) => {
  try {
    // Validar dados de entrada
    const { error, value } = createSalaSchema.validate(req.body);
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

    // Verificar se número da sala já existe
    const salaExistente = await Sala.buscarPorNumero(value.numero);
    if (salaExistente) {
      return res.status(409).json({
        success: false,
        message: 'Número da sala já está em uso'
      });
    }

    // Criar sala
    const novaSala = await Sala.criar(value);

    res.status(201).json({
      success: true,
      message: 'Sala criada com sucesso',
      data: {
        sala: novaSala.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao criar sala:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/salas/:id - Atualizar sala (apenas admin)
router.put('/:id', authenticateToken, requireAdmin, logAction('UPDATE_ROOM'), async (req, res) => {
  try {
    const { id } = req.params;

    // Validar dados de entrada
    const { error, value } = updateSalaSchema.validate(req.body);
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

    // Verificar se sala existe
    const sala = await Sala.buscarPorId(id);
    if (!sala) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada'
      });
    }

    // Se está alterando número, verificar se já existe
    if (value.numero && value.numero !== sala.numero) {
      const salaExistente = await Sala.buscarPorNumero(value.numero);
      if (salaExistente) {
        return res.status(409).json({
          success: false,
          message: 'Número da sala já está em uso'
        });
      }
    }

    // Atualizar sala
    const salaAtualizada = await Sala.atualizar(id, value);

    res.json({
      success: true,
      message: 'Sala atualizada com sucesso',
      data: {
        sala: salaAtualizada.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao atualizar sala:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/salas/:id/qr - Regenerar QR Code da sala (apenas admin)
router.put('/:id/qr', authenticateToken, requireAdmin, logAction('REGENERATE_QR'), async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar se sala existe
    const sala = await Sala.buscarPorId(id);
    if (!sala) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada'
      });
    }

    // Regenerar QR Code
    const novoQRCode = await Sala.regenerarQRCode(id);

    res.json({
      success: true,
      message: 'QR Code regenerado com sucesso',
      data: {
        qrCode: novoQRCode
      }
    });

  } catch (error) {
    console.error('Erro ao regenerar QR Code:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// DELETE /api/salas/:id - Desativar sala (apenas admin)
router.delete('/:id', authenticateToken, requireAdmin, logAction('DEACTIVATE_ROOM'), async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar se sala existe
    const sala = await Sala.buscarPorId(id);
    if (!sala) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada'
      });
    }

    // Desativar sala
    await Sala.desativar(id);

    res.json({
      success: true,
      message: 'Sala desativada com sucesso'
    });

  } catch (error) {
    console.error('Erro ao desativar sala:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/salas/:id/ativar - Reativar sala (apenas admin)
router.put('/:id/ativar', authenticateToken, requireAdmin, logAction('ACTIVATE_ROOM'), async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar se sala existe
    const sala = await Sala.buscarPorId(id);
    if (!sala) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada'
      });
    }

    // Reativar sala
    await Sala.atualizar(id, { ativo: true });

    res.json({
      success: true,
      message: 'Sala reativada com sucesso'
    });

  } catch (error) {
    console.error('Erro ao reativar sala:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/salas/:id/stats - Obter estatísticas da sala
router.get('/:id/stats', authenticateToken, requireTecnicoOrAdmin, logAction('GET_ROOM_STATS'), async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar se sala existe
    const sala = await Sala.buscarPorId(id);
    if (!sala) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada'
      });
    }

    // Obter estatísticas
    const stats = await Sala.obterEstatisticas(id);

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Erro ao obter estatísticas da sala:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/salas/:id/chamados - Obter chamados recentes da sala
router.get('/:id/chamados', authenticateToken, requireTecnicoOrAdmin, logAction('GET_ROOM_CALLS'), async (req, res) => {
  try {
    const { id } = req.params;
    const { limite = 10 } = req.query;

    // Verificar se sala existe
    const sala = await Sala.buscarPorId(id);
    if (!sala) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada'
      });
    }

    // Obter chamados recentes
    const chamados = await Sala.obterChamadosRecentes(id, parseInt(limite));

    res.json({
      success: true,
      data: {
        chamados
      }
    });

  } catch (error) {
    console.error('Erro ao obter chamados da sala:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

module.exports = router;