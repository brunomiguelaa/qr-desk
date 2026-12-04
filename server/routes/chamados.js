const express = require('express');
const Joi = require('joi');
const Chamado = require('../models/Chamado');
const Sala = require('../models/Sala');
const { 
  authenticateToken, 
  requireAdmin, 
  requireTecnicoOrAdmin,
  logAction 
} = require('../middleware/auth');

const router = express.Router();

// Schema de validação para criação de chamado
const createChamadoSchema = Joi.object({
  salaId: Joi.string().uuid().required().messages({
    'string.base': 'ID da sala deve ser uma string',
    'string.uuid': 'ID da sala deve ser um UUID válido',
    'any.required': 'ID da sala é obrigatório'
  }),
  categoria: Joi.string().valid(
    'projetor', 'cabo_hdmi', 'login_senha', 'notebook', 'pilha_projetor', 'audio', 'hardware', 'software', 'rede', 'outros'
  ).required().messages({
    'any.only': 'Categoria deve ser uma das opções válidas',
    'any.required': 'Categoria é obrigatória'
  }),
  descricao: Joi.string().min(10).max(1000).required().messages({
    'string.min': 'Descrição deve ter pelo menos 10 caracteres',
    'string.max': 'Descrição deve ter no máximo 1000 caracteres',
    'any.required': 'Descrição é obrigatória'
  }),
  prioridade: Joi.string().valid('normal', 'urgente').optional().default('normal').messages({
    'any.only': 'Prioridade deve ser normal ou urgente'
  }),
  solicitante: Joi.string().min(2).max(100).required().messages({
    'string.min': 'Nome do solicitante deve ter pelo menos 2 caracteres',
    'string.max': 'Nome do solicitante deve ter no máximo 100 caracteres',
    'any.required': 'Nome do solicitante é obrigatório'
  }),
  contato: Joi.string().max(100).optional().allow('').messages({
    'string.max': 'Contato deve ter no máximo 100 caracteres'
  })
});

// Schema de validação para atualização de chamado
const updateChamadoSchema = Joi.object({
  categoria: Joi.string().valid(
    'projetor', 'cabo_hdmi', 'login_senha', 'notebook', 'pilha_projetor', 'audio'
  ).optional(),
  descricao: Joi.string().min(10).max(1000).optional(),
  prioridade: Joi.string().valid('normal', 'urgente').optional(),
  solicitante: Joi.string().min(2).max(100).optional(),
  contato: Joi.string().max(100).optional().allow('')
});

// Schema de validação para observações
const observacaoSchema = Joi.object({
  observacao: Joi.string().min(5).max(500).required().messages({
    'string.min': 'Observação deve ter pelo menos 5 caracteres',
    'string.max': 'Observação deve ter no máximo 500 caracteres',
    'any.required': 'Observação é obrigatória'
  })
});

// Schema para validação de categoria de resolução
const categoriaResolucaoSchema = Joi.object({
  categoria_resolucao: Joi.string().min(5).max(500).required().messages({
    'string.min': 'Categoria de resolução deve ter pelo menos 5 caracteres',
    'string.max': 'Categoria de resolução deve ter no máximo 500 caracteres',
    'any.required': 'Categoria de resolução é obrigatória'
  })
});

// GET /api/chamados - Listar chamados
router.get('/', authenticateToken, requireTecnicoOrAdmin, logAction('LIST_CALLS'), async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '', 
      status = '',
      categoria = '',
      prioridade = '',
      salaId = '',
      tecnicoId = '',
      dataInicio = '',
      dataFim = ''
    } = req.query;

    const filtros = {
      limite: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      busca: search,
      ...(status && { status }),
      ...(categoria && { categoria }),
      ...(prioridade && { prioridade }),
      ...(salaId && { sala_id: salaId }),
      ...(tecnicoId && { tecnico_id: tecnicoId }),
      ...(dataInicio && { data_inicio: dataInicio }),
      ...(dataFim && { data_fim: dataFim })
    };

    // Se não for admin, mostrar apenas chamados do próprio técnico
    if (req.user.tipo === 'tecnico_apoio') {
      filtros.tecnico_id = req.user.id;
    }

    const chamados = await Chamado.listar(filtros);
    const total = await Chamado.contar(filtros);

    res.json({
      success: true,
      data: {
        chamados: chamados.map(c => c.toJSON()),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    console.error('Erro ao listar chamados:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/chamados/stats - Obter estatísticas de chamados
router.get('/stats', authenticateToken, requireTecnicoOrAdmin, logAction('GET_CALLS_STATS'), async (req, res) => {
  try {
    const { periodo = 'mes' } = req.query;
    
    // Se não for admin, mostrar apenas estatísticas do próprio técnico
    const filtros = req.user.tipo === 'tecnico' ? { tecnicoId: req.user.id } : {};
    
    const stats = await Chamado.obterEstatisticas(periodo, filtros);

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Erro ao obter estatísticas de chamados:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/chamados/:id - Buscar chamado por ID
router.get('/:id', authenticateToken, requireTecnicoOrAdmin, logAction('GET_CALL'), async (req, res) => {
  try {
    const { id } = req.params;
    const chamado = await Chamado.buscarPorId(id);

    if (!chamado) {
      return res.status(404).json({
        success: false,
        message: 'Chamado não encontrado'
      });
    }

    // Se não for admin, verificar se é o técnico responsável
    if (req.user.tipo === 'tecnico' && chamado.tecnicoId && chamado.tecnicoId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado'
      });
    }

    res.json({
      success: true,
      data: {
        chamado: chamado.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao buscar chamado:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/chamados - Criar chamado
router.post('/', logAction('CREATE_CALL'), async (req, res) => {
  try {
    // Validar dados de entrada
    const { error, value } = createChamadoSchema.validate(req.body);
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

    // Verificar se sala existe e está ativa
    console.log('Buscando sala com ID:', value.salaId);
    const sala = await Sala.buscarPorId(value.salaId);
    console.log('Sala encontrada:', sala ? { id: sala.id, nome: sala.nome, ativo: sala.ativo } : 'null');
    
    if (!sala || !sala.ativo) {
      console.log('Sala não encontrada ou inativa');
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada ou inativa'
      });
    }

    // Criar chamado
    const dadosChamado = {
      sala_id: value.salaId,
      titulo: `${value.categoria} - ${value.solicitante}`,
      descricao: value.descricao,
      categoria: value.categoria,
      prioridade: value.prioridade,
      usuario_id: req.user?.id || null,
      solicitante: value.solicitante
    };
    
    const novoChamado = await Chamado.criar(dadosChamado);

    // Notificar via WebSocket sobre novo chamado
    console.log('=== DEBUG NOTIFICAÇÃO ===');
    console.log('global.socketEmit existe:', !!global.socketEmit);
    console.log('notificarNovoChamado existe:', !!(global.socketEmit && global.socketEmit.notificarNovoChamado));
    console.log('Dados do chamado para notificação:', {
      id: novoChamado.id,
      numero: novoChamado.numero,
      titulo: novoChamado.titulo,
      prioridade: novoChamado.prioridade
    });
    
    if (global.socketEmit && global.socketEmit.notificarNovoChamado) {
      console.log('Enviando notificação de novo chamado...');
      global.socketEmit.notificarNovoChamado(novoChamado);
      
      // Se for chamado urgente, enviar notificação especial
      if (novoChamado.prioridade === 'urgente') {
        console.log('Enviando notificação urgente...');
        global.socketEmit.notificarChamadoUrgente(novoChamado);
      }
    } else {
      console.log('ERRO: Funções de notificação não disponíveis');
    }

    res.status(201).json({
      success: true,
      message: 'Chamado criado com sucesso',
      data: {
        chamado: novoChamado.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao criar chamado:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/chamados/:id - Atualizar chamado (apenas admin)
router.put('/:id', authenticateToken, requireAdmin, logAction('UPDATE_CALL'), async (req, res) => {
  try {
    const { id } = req.params;

    // Validar dados de entrada
    const { error, value } = updateChamadoSchema.validate(req.body);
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

    // Verificar se chamado existe
    const chamado = await Chamado.buscarPorId(id);
    if (!chamado) {
      return res.status(404).json({
        success: false,
        message: 'Chamado não encontrado'
      });
    }

    // Atualizar chamado
    const chamadoAtualizado = await Chamado.atualizar(id, value);

    res.json({
      success: true,
      message: 'Chamado atualizado com sucesso',
      data: {
        chamado: chamadoAtualizado.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao atualizar chamado:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/chamados/:id/assumir - Assumir chamado (técnico ou admin)
router.put('/:id/assumir', authenticateToken, requireTecnicoOrAdmin, logAction('ASSUME_CALL'), async (req, res) => {
  try {
    const { id } = req.params;
    console.log('DEBUG - ID recebido:', id, 'Tipo:', typeof id);

    // Verificar se chamado existe
    const chamado = await Chamado.buscarPorId(id);
    if (!chamado) {
      return res.status(404).json({
        success: false,
        message: 'Chamado não encontrado'
      });
    }

    // Verificar se chamado pode ser assumido
    if (chamado.status !== 'aberto') {
      return res.status(400).json({
        success: false,
        message: 'Chamado não pode ser assumido no status atual'
      });
    }

    // Assumir chamado
    const chamadoAtualizado = await Chamado.assumir(id, req.user.id);

    res.json({
      success: true,
      message: 'Chamado assumido com sucesso',
      data: {
        chamado: chamadoAtualizado.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao assumir chamado:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/chamados/:id/finalizar - Finalizar chamado
router.put('/:id/finalizar', authenticateToken, requireTecnicoOrAdmin, logAction('FINISH_CALL'), async (req, res) => {
  try {
    const { id } = req.params;
    const { categoria_resolucao } = req.body;

    // Validar dados de entrada
    const { error } = categoriaResolucaoSchema.validate({ categoria_resolucao });
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    // Verificar se chamado existe
    const chamado = await Chamado.buscarPorId(id);
    if (!chamado) {
      return res.status(404).json({
        success: false,
        message: 'Chamado não encontrado'
      });
    }

    // Verificar se é o técnico responsável ou admin
    if (req.user.tipo === 'tecnico' && chamado.tecnicoId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Apenas o técnico responsável pode finalizar o chamado'
      });
    }

    // Verificar se chamado pode ser finalizado
    if (chamado.status !== 'em_atendimento') {
      return res.status(400).json({
        success: false,
        message: 'Chamado deve estar em atendimento para ser finalizado'
      });
    }

    // Finalizar chamado
    const chamadoAtualizado = await Chamado.finalizar(id, req.user.id, categoria_resolucao);

    res.json({
      success: true,
      message: 'Chamado finalizado com sucesso',
      data: {
        chamado: chamadoAtualizado.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao finalizar chamado:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/chamados/:id/reabrir - Reabrir chamado (apenas admin)
router.put('/:id/reabrir', authenticateToken, requireAdmin, logAction('REOPEN_CALL'), async (req, res) => {
  try {
    const { id } = req.params;
    const { observacao } = req.body;

    // Verificar se chamado existe
    const chamado = await Chamado.buscarPorId(id);
    if (!chamado) {
      return res.status(404).json({
        success: false,
        message: 'Chamado não encontrado'
      });
    }

    // Verificar se chamado pode ser reaberto
    if (chamado.status !== 'finalizado') {
      return res.status(400).json({
        success: false,
        message: 'Apenas chamados finalizados podem ser reabertos'
      });
    }

    // Reabrir chamado
    const chamadoAtualizado = await Chamado.reabrir(id, req.user.id, observacao);

    res.json({
      success: true,
      message: 'Chamado reaberto com sucesso',
      data: {
        chamado: chamadoAtualizado.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao reabrir chamado:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/chamados/:id/observacoes - Adicionar observação
router.post('/:id/observacoes', authenticateToken, requireTecnicoOrAdmin, logAction('ADD_OBSERVATION'), async (req, res) => {
  try {
    const { id } = req.params;

    // Validar dados de entrada
    const { error, value } = observacaoSchema.validate(req.body);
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

    // Verificar se chamado existe
    const chamado = await Chamado.buscarPorId(id);
    if (!chamado) {
      return res.status(404).json({
        success: false,
        message: 'Chamado não encontrado'
      });
    }

    // Verificar se é o técnico responsável ou admin
    if (req.user.tipo === 'tecnico' && chamado.tecnicoId && chamado.tecnicoId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Apenas o técnico responsável pode adicionar observações'
      });
    }

    // Adicionar observação
    const chamadoAtualizado = await Chamado.adicionarObservacao(id, req.user.id, value.observacao);

    res.json({
      success: true,
      message: 'Observação adicionada com sucesso',
      data: {
        chamado: chamadoAtualizado.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao adicionar observação:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/chamados/:id/prioridade - Atualizar prioridade
router.put('/:id/prioridade', authenticateToken, requireTecnicoOrAdmin, logAction('UPDATE_PRIORITY'), async (req, res) => {
  try {
    const { id } = req.params;
    const { prioridade } = req.body;

    // Validar prioridade
    if (!['normal', 'urgente'].includes(prioridade)) {
      return res.status(400).json({
        success: false,
        message: 'Prioridade deve ser normal ou urgente'
      });
    }

    // Verificar se chamado existe
    const chamado = await Chamado.buscarPorId(id);
    if (!chamado) {
      return res.status(404).json({
        success: false,
        message: 'Chamado não encontrado'
      });
    }

    // Verificar se é o técnico responsável ou admin
    if (req.user.tipo === 'tecnico' && chamado.tecnicoId && chamado.tecnicoId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Apenas o técnico responsável pode alterar a prioridade'
      });
    }

    // Atualizar prioridade
    const chamadoAtualizado = await Chamado.atualizarPrioridade(id, prioridade, req.user.id);

    res.json({
      success: true,
      message: 'Prioridade atualizada com sucesso',
      data: {
        chamado: chamadoAtualizado.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao atualizar prioridade:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/chamados/categorias - Obter categorias disponíveis
router.get('/categorias', (req, res) => {
  const categorias = [
    { value: 'projetor', label: 'Projetor' },
    { value: 'cabo_hdmi', label: 'Cabo HDMI' },
    { value: 'login_senha', label: 'Login e Senha' },
    { value: 'notebook', label: 'Notebook' },
    { value: 'pilha_projetor', label: 'Pilha do Projetor' },
    { value: 'audio', label: 'Áudio' }
  ];

  res.json({
    success: true,
    data: {
      categorias
    }
  });
});

// GET /api/chamados/prioridades - Obter prioridades disponíveis
router.get('/prioridades', (req, res) => {
  const prioridades = [
    { value: 'baixa', label: 'Baixa' },
    { value: 'media', label: 'Média' },
    { value: 'alta', label: 'Alta' },
    { value: 'urgente', label: 'Urgente' }
  ];

  res.json({
    success: true,
    data: {
      prioridades
    }
  });
});

// Rota pública para criação de chamados via QR Code
router.post('/publico', logAction('CREATE_PUBLIC_CALL'), async (req, res) => {
  try {
    console.log('=== DEBUG CHAMADO PÚBLICO ===');
    console.log('Dados recebidos:', JSON.stringify(req.body, null, 2));
    console.log('Headers:', JSON.stringify(req.headers, null, 2));
    
    // Schema específico para chamados públicos
    const publicChamadoSchema = Joi.object({
      salaId: Joi.string().uuid().required().messages({
        'string.base': 'ID da sala deve ser uma string',
        'string.uuid': 'ID da sala deve ser um UUID válido',
        'any.required': 'ID da sala é obrigatório'
      }),
      titulo: Joi.string().min(5).max(200).required().messages({
        'string.min': 'Título deve ter pelo menos 5 caracteres',
        'string.max': 'Título deve ter no máximo 200 caracteres',
        'any.required': 'Título é obrigatório'
      }),
      descricao: Joi.string().min(10).max(1000).required().messages({
        'string.min': 'Descrição deve ter pelo menos 10 caracteres',
        'string.max': 'Descrição deve ter no máximo 1000 caracteres',
        'any.required': 'Descrição é obrigatória'
      }),
      prioridade: Joi.string().valid('normal', 'urgente').optional().default('normal').messages({
        'any.only': 'Prioridade deve ser normal ou urgente'
      }),
      solicitante: Joi.string().min(2).max(100).required().messages({
        'string.min': 'Nome do solicitante deve ter pelo menos 2 caracteres',
        'string.max': 'Nome do solicitante deve ter no máximo 100 caracteres',
        'any.required': 'Nome do solicitante é obrigatório'
      }),
      categoria: Joi.string().valid(
        'projetor', 'cabo_hdmi', 'login_senha', 'notebook', 'pilha_projetor', 'audio', 'hardware', 'software', 'rede', 'outros'
      ).optional().default('projetor').messages({
        'any.only': 'Categoria deve ser uma das opções válidas'
      })
    });

    // Validar dados de entrada
    const { error, value } = publicChamadoSchema.validate(req.body);
    console.log('Resultado da validação:', { error: error?.details, value });
    
    if (error) {
      console.log('Erro de validação:', error.details);
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    // Verificar se sala existe e está ativa
    const sala = await Sala.buscarPorId(value.salaId);
    if (!sala || !sala.ativo) {
      return res.status(404).json({
        success: false,
        message: 'Sala não encontrada ou inativa'
      });
    }

    // Criar chamado público
    const dadosChamado = {
      sala_id: value.salaId,
      titulo: value.titulo,
      descricao: value.descricao,
      categoria: value.categoria,
      prioridade: value.prioridade,
      usuario_id: null, // Chamado público não tem usuário associado
      status: 'aberto',
      solicitante: value.solicitante
    };
    
    const novoChamado = await Chamado.criar(dadosChamado);

    // Notificar via WebSocket sobre novo chamado
    console.log('=== DEBUG NOTIFICAÇÃO PÚBLICA ===');
    console.log('global.socketEmit existe:', !!global.socketEmit);
    console.log('notificarNovoChamado existe:', !!(global.socketEmit && global.socketEmit.notificarNovoChamado));
    console.log('Dados do chamado para notificação:', {
      id: novoChamado.id,
      numero: novoChamado.numero,
      titulo: novoChamado.titulo,
      prioridade: novoChamado.prioridade
    });
    
    if (global.socketEmit && global.socketEmit.notificarNovoChamado) {
      console.log('Enviando notificação de novo chamado público...');
      global.socketEmit.notificarNovoChamado(novoChamado);
      
      // Se for chamado urgente, enviar notificação especial
      if (novoChamado.prioridade === 'urgente') {
        console.log('Enviando notificação urgente pública...');
        global.socketEmit.notificarChamadoUrgente(novoChamado);
      }
    } else {
      console.log('ERRO: Funções de notificação não disponíveis na rota pública');
    }

    res.status(201).json({
      success: true,
      message: 'Chamado criado com sucesso',
      data: {
        chamado: novoChamado.toJSON()
      }
    });

  } catch (error) {
    console.error('Erro ao criar chamado público:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

module.exports = router;
