const express = require('express');
const { query } = require('../config/database');
const { authenticateToken, requireTecnicoOrAdmin } = require('../middleware/auth');
const Dashboard = require('../models/Dashboard');

const router = express.Router();

// GET /api/dashboard/overview - Visão geral do dashboard
router.get('/overview', authenticateToken, requireTecnicoOrAdmin, async (req, res) => {
  try {
    const { periodo = 'semana', dataInicio, dataFim, salaId, tecnicoId } = req.query;

    let whereParts = [];
    let params = [];
    let idx = 1;

    if (dataInicio) {
      whereParts.push(`tempo_abertura >= $${idx++}`);
      params.push(dataInicio);
    }
    if (dataFim) {
      whereParts.push(`tempo_abertura <= $${idx++}`);
      params.push(`${dataFim} 23:59:59`);
    }
    if (!dataInicio && !dataFim) {
      if (periodo === 'dia') {
        whereParts.push('tempo_abertura >= CURRENT_DATE');
      } else if (periodo === 'semana') {
        whereParts.push(`tempo_abertura >= CURRENT_DATE - INTERVAL '7 days'`);
      } else if (periodo === 'mes') {
        whereParts.push(`tempo_abertura >= CURRENT_DATE - INTERVAL '30 days'`);
      } else if (/^\d+$/.test(String(periodo))) {
        whereParts.push(`tempo_abertura >= CURRENT_DATE - INTERVAL '${periodo} days'`);
      } else {
        whereParts.push(`tempo_abertura >= CURRENT_DATE - INTERVAL '7 days'`);
      }
    }
    if (salaId) {
      whereParts.push(`sala_id = $${idx++}`);
      params.push(salaId);
    }
    if (tecnicoId) {
      whereParts.push(`tecnico_id = $${idx++}`);
      params.push(tecnicoId);
    }

    const whereClause = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';

    const estatisticasGerais = await query(`
      SELECT 
        COUNT(*) as total_chamados,
        COUNT(CASE WHEN status = 'aberto' THEN 1 END) as abertos,
        COUNT(CASE WHEN status = 'em_atendimento' THEN 1 END) as em_atendimento,
        COUNT(CASE WHEN status = 'finalizado' THEN 1 END) as finalizados,
        COUNT(CASE WHEN prioridade = 'urgente' THEN 1 END) as urgentes
      FROM chamados
      ${whereClause}
    `, params);

    const chamadosPorHora = await query(`
      SELECT 
        EXTRACT(HOUR FROM tempo_abertura) as hora,
        COUNT(*) as total
      FROM chamados
      ${whereClause}
      GROUP BY EXTRACT(HOUR FROM tempo_abertura)
      ORDER BY hora
    `, params);

    let whereSalasParts = ['s.ativo = true'];
    let paramsSalas = [];
    let idxSalas = 1;
    if (dataInicio) {
      whereSalasParts.push(`c.tempo_abertura >= $${idxSalas++}`);
      paramsSalas.push(dataInicio);
    }
    if (dataFim) {
      whereSalasParts.push(`c.tempo_abertura <= $${idxSalas++}`);
      paramsSalas.push(`${dataFim} 23:59:59`);
    }
    if (!dataInicio && !dataFim) {
      if (periodo === 'dia') {
        whereSalasParts.push('c.tempo_abertura >= CURRENT_DATE');
      } else if (periodo === 'semana') {
        whereSalasParts.push(`c.tempo_abertura >= CURRENT_DATE - INTERVAL '7 days'`);
      } else if (periodo === 'mes') {
        whereSalasParts.push(`c.tempo_abertura >= CURRENT_DATE - INTERVAL '30 days'`);
      } else if (/^\d+$/.test(String(periodo))) {
        whereSalasParts.push(`c.tempo_abertura >= CURRENT_DATE - INTERVAL '${periodo} days'`);
      } else {
        whereSalasParts.push(`c.tempo_abertura >= CURRENT_DATE - INTERVAL '7 days'`);
      }
    }
    if (salaId) {
      whereSalasParts.push(`s.id = $${idxSalas++}`);
      paramsSalas.push(salaId);
    }
    const whereSalas = whereSalasParts.length ? `WHERE ${whereSalasParts.join(' AND ')}` : '';

    const topSalas = await query(`
      SELECT 
        s.numero,
        s.nome,
        COUNT(c.id) as total_chamados,
        COUNT(CASE WHEN c.status = 'finalizado' THEN 1 END) as finalizados,
        AVG(c.tempo_resposta_minutos) as tempo_medio
      FROM salas s
      LEFT JOIN chamados c ON s.id = c.sala_id 
      ${whereSalas}
      GROUP BY s.id, s.numero, s.nome
      HAVING COUNT(c.id) > 0
      ORDER BY total_chamados DESC
      LIMIT 5
    `, paramsSalas);

    let whereTecParts = ["u.tipo IN ('tecnico_apoio', 'admin_geral')", 'u.ativo = true'];
    let paramsTec = [];
    let idxTec = 1;
    whereTecParts.push("c.status = 'finalizado'");
    if (dataInicio) {
      whereTecParts.push(`c.tempo_finalizacao >= $${idxTec++}`);
      paramsTec.push(dataInicio);
    }
    if (dataFim) {
      whereTecParts.push(`c.tempo_finalizacao <= $${idxTec++}`);
      paramsTec.push(`${dataFim} 23:59:59`);
    }
    if (!dataInicio && !dataFim) {
      if (periodo === 'dia') {
        whereTecParts.push('c.tempo_finalizacao >= CURRENT_DATE');
      } else if (periodo === 'semana') {
        whereTecParts.push(`c.tempo_finalizacao >= CURRENT_DATE - INTERVAL '7 days'`);
      } else if (periodo === 'mes') {
        whereTecParts.push(`c.tempo_finalizacao >= CURRENT_DATE - INTERVAL '30 days'`);
      } else if (/^\d+$/.test(String(periodo))) {
        whereTecParts.push(`c.tempo_finalizacao >= CURRENT_DATE - INTERVAL '${periodo} days'`);
      } else {
        whereTecParts.push(`c.tempo_finalizacao >= CURRENT_DATE - INTERVAL '7 days'`);
      }
    }
    if (tecnicoId) {
      whereTecParts.push(`u.id = $${idxTec++}`);
      paramsTec.push(tecnicoId);
    }
    const whereTec = whereTecParts.length ? `WHERE ${whereTecParts.join(' AND ')}` : '';

    const topTecnicos = await query(`
      SELECT 
        u.nome,
        COUNT(c.id) as chamados_atendidos,
        AVG(c.tempo_resposta_minutos) as tempo_medio_resposta
      FROM usuarios u
      LEFT JOIN chamados c ON u.id = c.tecnico_id 
      ${whereTec}
      GROUP BY u.id, u.nome
      HAVING COUNT(c.id) > 0
      ORDER BY chamados_atendidos DESC
      LIMIT 5
    `, paramsTec);

    const tempoResposta = await query(`
      SELECT 
        DATE(tempo_abertura) as data,
        AVG(tempo_resposta_minutos) as tempo_medio,
        COUNT(*) as total_chamados
      FROM chamados
      ${whereClause} AND status = 'finalizado'
      GROUP BY DATE(tempo_abertura)
      ORDER BY data
    `, params);

    // Converter strings para números no overview
    const overviewData = estatisticasGerais.rows[0];
    const overview = {
      total_chamados: parseInt(overviewData.total_chamados) || 0,
      abertos: parseInt(overviewData.abertos) || 0,
      em_atendimento: parseInt(overviewData.em_atendimento) || 0,
      finalizados: parseInt(overviewData.finalizados) || 0,
      urgentes: parseInt(overviewData.urgentes) || 0
    };

    // Converter strings para números no ranking de salas
    const rankingSalas = topSalas.rows.map(sala => ({
      ...sala,
      total_chamados: parseInt(sala.total_chamados) || 0,
      finalizados: parseInt(sala.finalizados) || 0,
      tempo_medio: parseFloat(sala.tempo_medio) || 0
    }));

    // Converter strings para números na performance de técnicos
    const performanceTecnicos = topTecnicos.rows.map(tecnico => ({
      ...tecnico,
      chamados_atendidos: parseInt(tecnico.chamados_atendidos) || 0,
      tempo_medio_resposta: parseFloat(tecnico.tempo_medio_resposta) || 0
    }));

    // Converter strings para números nas estatísticas de tempo
    const estatisticasTempo = {
      chamadosPorHora: chamadosPorHora.rows.map(item => ({
        ...item,
        total: parseInt(item.total) || 0
      })),
      tempoResposta: tempoResposta.rows.map(item => ({
        ...item,
        tempo_medio: parseFloat(item.tempo_medio) || 0,
        total_chamados: parseInt(item.total_chamados) || 0
      }))
    };

    res.json({
      overview,
      rankingSalas,
      recorrencia: [],
      performanceTecnicos,
      estatisticasTempo,
      alertas: []
    });

  } catch (error) {
    console.error('Erro ao buscar overview do dashboard:', error);
    res.status(500).json({
      error: 'Erro interno do servidor'
    });
  }
});

// GET /api/dashboard/ranking-salas - Ranking de salas com mais chamados
router.get('/ranking-salas', authenticateToken, requireTecnicoOrAdmin, async (req, res) => {
  try {
    const { periodo = 'semana' } = req.query;

    let whereClause = '';
    if (periodo === 'dia') {
      whereClause = 'AND c.tempo_abertura >= CURRENT_DATE';
    } else if (periodo === 'semana') {
      whereClause = 'AND c.tempo_abertura >= CURRENT_DATE - INTERVAL \'7 days\'';
    } else if (periodo === 'mes') {
      whereClause = 'AND c.tempo_abertura >= CURRENT_DATE - INTERVAL \'30 days\'';
    }

    const result = await query(`
      SELECT 
        s.id,
        s.numero,
        s.nome,
        COUNT(c.id) as total_chamados,
        COUNT(CASE WHEN c.status = 'aberto' THEN 1 END) as abertos,
        COUNT(CASE WHEN c.status = 'em_atendimento' THEN 1 END) as em_atendimento,
        COUNT(CASE WHEN c.status = 'finalizado' THEN 1 END) as finalizados,
        COUNT(CASE WHEN c.prioridade = 'urgente' THEN 1 END) as urgentes,
        AVG(c.tempo_resposta_minutos) as tempo_medio_resposta,
        COUNT(CASE WHEN c.status = 'finalizado' AND c.tempo_resposta_minutos <= 5 THEN 1 END) as resolucoes_rapidas,
        ROUND(
          (COUNT(CASE WHEN c.status = 'finalizado' AND c.tempo_resposta_minutos <= 5 THEN 1 END) * 100.0 / 
           NULLIF(COUNT(CASE WHEN c.status = 'finalizado' THEN 1 END), 0)), 2
        ) as percentual_resolucao_rapida
      FROM salas s
      LEFT JOIN chamados c ON s.id = c.sala_id ${whereClause}
      WHERE s.ativo = true
      GROUP BY s.id, s.numero, s.nome
      ORDER BY total_chamados DESC, s.numero
    `);

    res.json({
      ranking: result.rows,
      periodo
    });

  } catch (error) {
    console.error('Erro ao buscar ranking de salas:', error);
    res.status(500).json({
      error: 'Erro interno do servidor'
    });
  }
});

// GET /api/dashboard/teste-simples - Endpoint de teste
router.get('/teste-simples', async (req, res) => {
  res.json({ message: 'Teste funcionando', timestamp: new Date() });
});

// GET /api/dashboard/relatorio-recorrencia - Relatório de recorrência com sugestões inteligentes
router.get('/relatorio-recorrencia', authenticateToken, requireTecnicoOrAdmin, async (req, res) => {
  try {
    console.log('🔍 Endpoint de recorrência chamado');
    console.log('📊 Query params:', req.query);
    console.log('👤 Usuário:', req.user);

    const dias = parseInt(req.query.dias) || 7;
    const limite = parseInt(req.query.limite) || 10;
    const salaId = req.query.salaId || null;
    const tecnicoId = req.query.tecnicoId || null;

    // Query para buscar salas com recorrência de problemas e análise de padrões
    const salasRecorrencia = await query(`
      WITH chamados_categorizados AS (
        SELECT 
          c.id,
          c.sala_id,
          c.status,
          c.tempo_abertura,
          c.tempo_finalizacao,
          c.tempo_resposta_minutos,
          CASE 
            WHEN c.observacoes ILIKE '%projetor%' THEN 'projetor'
            WHEN c.observacoes ILIKE '%cabo%hdmi%' THEN 'cabo_hdmi'
            WHEN c.observacoes ILIKE '%credenci%' OR c.observacoes ILIKE '%login%' OR c.observacoes ILIKE '%senha%' THEN 'login_senha'
            WHEN c.observacoes ILIKE '%notebook%' THEN 'notebook'
            WHEN c.observacoes ILIKE '%pilha%' THEN 'pilha_projetor'
            WHEN c.observacoes ILIKE '%audio%' OR c.observacoes ILIKE '%áudio%' OR c.observacoes ILIKE '%som%' THEN 'audio'
            WHEN c.observacoes ILIKE '%instruc%' OR c.observacoes ILIKE '%instruç%' THEN 'instrucao'
            ELSE c.categoria
          END AS categoria_final
        FROM chamados c
        WHERE c.ativo = true AND (
          (c.status = 'finalizado' AND c.tempo_finalizacao >= CURRENT_DATE - INTERVAL '1 day' * $1)
          OR (c.status != 'finalizado' AND c.tempo_abertura >= CURRENT_DATE - INTERVAL '1 day' * $1)
        )
        AND ($2::uuid IS NULL OR c.sala_id = $2)
        AND ($3::uuid IS NULL OR c.tecnico_id = $3)
      )
      SELECT 
        s.id,
        s.numero,
        s.nome,
        s.descricao,
        COUNT(c.id) as total_chamados,
        COUNT(CASE WHEN c.status = 'finalizado' THEN 1 END) as finalizados,
        COUNT(CASE WHEN c.status != 'finalizado' THEN 1 END) as pendentes,
        AVG(CASE 
          WHEN c.tempo_finalizacao IS NOT NULL 
          THEN EXTRACT(EPOCH FROM (c.tempo_finalizacao - c.tempo_abertura))/3600 
        END) as tempo_medio_resposta,
        CASE 
          WHEN COUNT(c.id) >= 10 THEN 'Alto'
          WHEN COUNT(c.id) >= 5 THEN 'Médio'
          ELSE 'Baixo'
        END as nivel_recorrencia,
        COUNT(CASE WHEN c.categoria_final = 'projetor' THEN 1 END) as problemas_projetor,
        COUNT(CASE WHEN c.categoria_final = 'cabo_hdmi' THEN 1 END) as problemas_cabo_hdmi,
        COUNT(CASE WHEN c.categoria_final = 'login_senha' THEN 1 END) as problemas_login_senha,
        COUNT(CASE WHEN c.categoria_final = 'notebook' THEN 1 END) as problemas_notebook,
        COUNT(CASE WHEN c.categoria_final = 'pilha_projetor' THEN 1 END) as problemas_pilha_projetor,
        COUNT(CASE WHEN c.categoria_final = 'audio' THEN 1 END) as problemas_audio,
        COUNT(CASE WHEN c.categoria_final = 'instrucao' THEN 1 END) as problemas_instrucao,
        COUNT(CASE WHEN EXTRACT(DOW FROM c.tempo_abertura) IN (1,2,3,4,5) THEN 1 END) as chamados_dias_uteis,
        COUNT(CASE WHEN EXTRACT(DOW FROM c.tempo_abertura) IN (0,6) THEN 1 END) as chamados_fins_semana,
        COUNT(CASE WHEN EXTRACT(HOUR FROM c.tempo_abertura) BETWEEN 7 AND 12 THEN 1 END) as chamados_manha,
        COUNT(CASE WHEN EXTRACT(HOUR FROM c.tempo_abertura) BETWEEN 13 AND 18 THEN 1 END) as chamados_tarde,
        COUNT(CASE WHEN EXTRACT(HOUR FROM c.tempo_abertura) BETWEEN 19 AND 23 THEN 1 END) as chamados_noite
      FROM salas s
      LEFT JOIN chamados_categorizados c ON s.id = c.sala_id 
      GROUP BY s.id, s.numero, s.nome, s.descricao
      HAVING COUNT(c.id) > 0
      ORDER BY total_chamados DESC
      LIMIT $4
    `, [dias, salaId, tecnicoId, limite]);

    console.log('📊 Resultado da query salasRecorrencia:', salasRecorrencia);

    // Verificar se o resultado tem a propriedade rows (resultado do pg)
    const salasArray = salasRecorrencia.rows || salasRecorrencia;
    
    console.log('📊 Array de salas:', salasArray);

    // Função para gerar sugestões inteligentes baseadas em padrões
    const gerarSugestaoInteligente = (sala) => {
      const categorias = [
        { nome: 'projetor', count: parseInt(sala.problemas_projetor) },
        { nome: 'cabo_hdmi', count: parseInt(sala.problemas_cabo_hdmi) },
        { nome: 'login_senha', count: parseInt(sala.problemas_login_senha) },
        { nome: 'notebook', count: parseInt(sala.problemas_notebook) },
        { nome: 'pilha_projetor', count: parseInt(sala.problemas_pilha_projetor) },
        { nome: 'audio', count: parseInt(sala.problemas_audio) },
        { nome: 'instrucao', count: parseInt(sala.problemas_instrucao) }
      ];

      // Encontrar categoria mais problemática
      const categoriaPrincipal = categorias.reduce((max, cat) => 
        cat.count > max.count ? cat : max
      );

      const totalChamados = parseInt(sala.total_chamados);
      const percentualPrincipal = (categoriaPrincipal.count / totalChamados * 100).toFixed(1);

      let sugestao = '';
      let prioridade = 'baixa';
      let acoes = [];

      // Análise baseada na categoria principal
      if (categoriaPrincipal.count >= 3) {
        switch (categoriaPrincipal.nome) {
          case 'projetor':
            sugestao = `Manutenção preventiva do projetor urgente (${percentualPrincipal}% dos problemas)`;
            acoes = [
              'Verificação da lâmpada do projetor',
              'Limpeza do filtro de ar',
              'Teste de funcionamento geral',
              'Calibração de imagem e foco'
            ];
            prioridade = totalChamados >= 4 ? 'alta' : 'media';
            break;
          
          case 'cabo_hdmi':
            sugestao = `Substituição e verificação de cabos HDMI necessária (${percentualPrincipal}% dos problemas)`;
            acoes = [
              'Substituição de cabos HDMI defeituosos',
              'Teste de conectividade',
              'Verificação de portas HDMI',
              'Organização e proteção dos cabos'
            ];
            prioridade = totalChamados >= 3 ? 'alta' : 'media';
            break;
          
          case 'login_senha':
            sugestao = `Revisão do sistema de autenticação necessária (${percentualPrincipal}% dos problemas)`;
            acoes = [
              'Reset de senhas problemáticas',
              'Verificação de contas de usuário',
              'Atualização de credenciais',
              'Treinamento sobre acesso ao sistema'
            ];
            prioridade = totalChamados >= 5 ? 'alta' : 'media';
            break;
          
          case 'notebook':
            sugestao = `Manutenção dos notebooks da sala necessária (${percentualPrincipal}% dos problemas)`;
            acoes = [
              'Verificação de hardware dos notebooks',
              'Atualização de sistema operacional',
              'Limpeza e manutenção física',
              'Teste de bateria e carregadores'
            ];
            prioridade = totalChamados >= 4 ? 'alta' : 'media';
            break;
          
          case 'pilha_projetor':
            sugestao = `Substituição das pilhas do controle do projetor (${percentualPrincipal}% dos problemas)`;
            acoes = [
              'Substituição de pilhas do controle',
              'Teste de funcionamento do controle',
              'Verificação de contatos da bateria',
              'Limpeza do compartimento de pilhas'
            ];
            prioridade = totalChamados >= 2 ? 'media' : 'baixa';
            break;
          
          case 'audio':
            sugestao = `Sistema de áudio necessita revisão (${percentualPrincipal}% dos problemas)`;
            acoes = [
              'Teste de caixas de som',
              'Verificação de cabos de áudio',
              'Configuração de volume e qualidade',
              'Limpeza de conectores de áudio'
            ];
            prioridade = totalChamados >= 4 ? 'alta' : 'media';
            break;
          
          default:
            sugestao = `Investigação detalhada necessária (${percentualPrincipal}% dos problemas diversos)`;
            acoes = [
              'Análise detalhada dos chamados',
              'Identificação de padrões específicos',
              'Consulta com usuários frequentes',
              'Avaliação geral da sala'
            ];
            prioridade = 'media';
        }
      } else {
        sugestao = 'Manutenção preventiva de rotina suficiente';
        acoes = ['Monitoramento contínuo', 'Manutenção preventiva mensal'];
        prioridade = 'baixa';
      }

      // Análise temporal adicional
      const chamadosManha = parseInt(sala.chamados_manha);
      const chamadosTarde = parseInt(sala.chamados_tarde);
      
      if (chamadosManha > chamadosTarde * 1.5) {
        acoes.push('Foco na manutenção matinal (pico de problemas pela manhã)');
      } else if (chamadosTarde > chamadosManha * 1.5) {
        acoes.push('Foco na manutenção vespertina (pico de problemas à tarde)');
      }

      return {
        sugestao,
        prioridade,
        acoes,
        categoria_principal: categoriaPrincipal.nome,
        percentual_principal: percentualPrincipal,
        detalhes_categorias: categorias.filter(c => c.count > 0)
      };
    };

    // Gerar sugestões inteligentes para cada sala
    const salasComSugestoes = salasArray.map(sala => {
      const analiseInteligente = gerarSugestaoInteligente(sala);
      
      return {
        id: sala.id,
        numero: sala.numero,
        nome: sala.nome,
        descricao: sala.descricao,
        total_chamados: parseInt(sala.total_chamados),
        finalizados: parseInt(sala.finalizados),
        pendentes: parseInt(sala.pendentes),
        tempo_medio_resposta: sala.tempo_medio_resposta ? parseFloat(sala.tempo_medio_resposta).toFixed(2) : null,
        nivel_recorrencia: sala.nivel_recorrencia,
        nivelRecorrencia: sala.nivel_recorrencia,
        // Apenas as categorias corretas
        problemas_projetor: parseInt(sala.problemas_projetor),
        problemas_cabo_hdmi: parseInt(sala.problemas_cabo_hdmi),
        problemas_login_senha: parseInt(sala.problemas_login_senha),
        problemas_notebook: parseInt(sala.problemas_notebook),
        problemas_pilha_projetor: parseInt(sala.problemas_pilha_projetor),
        problemas_audio: parseInt(sala.problemas_audio),
        // Análise temporal
        chamados_dias_uteis: parseInt(sala.chamados_dias_uteis),
        chamados_fins_semana: parseInt(sala.chamados_fins_semana),
        chamados_manha: parseInt(sala.chamados_manha),
        chamados_tarde: parseInt(sala.chamados_tarde),
        chamados_noite: parseInt(sala.chamados_noite),
        // Sugestões inteligentes
        sugestao: analiseInteligente.sugestao,
        prioridade_manutencao: analiseInteligente.prioridade,
        acoes_recomendadas: analiseInteligente.acoes,
        categoria_principal: analiseInteligente.categoria_principal,
        percentual_categoria_principal: analiseInteligente.percentual_principal,
        detalhes_categorias: analiseInteligente.detalhes_categorias,
        // Estatísticas temporais
        distribuicao_temporal: {
          dias_uteis: parseInt(sala.chamados_dias_uteis),
          fins_semana: parseInt(sala.chamados_fins_semana),
          manha: parseInt(sala.chamados_manha),
          tarde: parseInt(sala.chamados_tarde),
          noite: parseInt(sala.chamados_noite)
        }
      };
    });

    // Estatísticas gerais
    const estatisticasGerais = {
      total_salas: salasComSugestoes.length,
      salas_prioridade_alta: salasComSugestoes.filter(s => s.prioridade_manutencao === 'alta').length,
      salas_prioridade_media: salasComSugestoes.filter(s => s.prioridade_manutencao === 'media').length,
      salas_prioridade_baixa: salasComSugestoes.filter(s => s.prioridade_manutencao === 'baixa').length,
      categoria_mais_problematica: salasComSugestoes.reduce((acc, sala) => {
        acc[sala.categoria_principal] = (acc[sala.categoria_principal] || 0) + 1;
        return acc;
      }, {})
    };

    res.json({
      salas: salasComSugestoes,
      parametros: {
        dias,
        limite
      },
      estatisticas: estatisticasGerais,
      resumo: {
        total_salas: salasComSugestoes.length,
        salas_alto_risco: salasComSugestoes.filter(s => s.nivelRecorrencia === 'Alto').length,
        salas_medio_risco: salasComSugestoes.filter(s => s.nivelRecorrencia === 'Médio').length,
        salas_baixo_risco: salasComSugestoes.filter(s => s.nivelRecorrencia === 'Baixo').length
      }
    });

  } catch (error) {
    console.error('❌ Erro ao buscar relatório de recorrência:', error);
    res.status(500).json({
      error: 'Erro interno do servidor',
      details: error.message
    });
  }
});

// GET /api/dashboard/performance-tecnicos - Performance dos técnicos
router.get('/performance-tecnicos', authenticateToken, requireTecnicoOrAdmin, async (req, res) => {
  try {
    const { periodo = 'semana' } = req.query;

    let whereClause = '';
    if (periodo === 'dia') {
      whereClause = 'AND c.tempo_finalizacao >= CURRENT_DATE';
    } else if (periodo === 'semana') {
      whereClause = 'AND c.tempo_finalizacao >= CURRENT_DATE - INTERVAL \'7 days\'';
    } else if (periodo === 'mes') {
      whereClause = 'AND c.tempo_finalizacao >= CURRENT_DATE - INTERVAL \'30 days\'';
    }

    const result = await query(`
      SELECT 
        u.id,
        u.nome,
        u.email,
        COUNT(c.id) as chamados_finalizados,
        AVG(c.tempo_resposta_minutos) as tempo_medio_resposta,
        MIN(c.tempo_resposta_minutos) as tempo_min_resposta,
        MAX(c.tempo_resposta_minutos) as tempo_max_resposta,
        COUNT(CASE WHEN c.tempo_resposta_minutos <= 5 THEN 1 END) as resolucoes_rapidas,
        ROUND(
          (COUNT(CASE WHEN c.tempo_resposta_minutos <= 5 THEN 1 END) * 100.0 / 
           NULLIF(COUNT(c.id), 0)), 2
        ) as percentual_resolucao_rapida
      FROM usuarios u
      LEFT JOIN chamados c ON u.id = c.tecnico_id 
        AND c.status = 'finalizado' ${whereClause}
      WHERE u.tipo = 'tecnico_apoio' AND u.ativo = true
      GROUP BY u.id, u.nome, u.email
      ORDER BY chamados_finalizados DESC, tempo_medio_resposta ASC
    `);

    res.json({
      performance: result.rows,
      periodo
    });

  } catch (error) {
    console.error('Erro ao buscar performance dos técnicos:', error);
    res.status(500).json({
      error: 'Erro interno do servidor'
    });
  }
});

// GET /api/dashboard/estatisticas-tempo - Estatísticas de tempo de resposta
router.get('/estatisticas-tempo', authenticateToken, requireTecnicoOrAdmin, async (req, res) => {
  try {
    const { periodo = 'semana' } = req.query;

    let whereClause = '';
    if (periodo === 'dia') {
      whereClause = 'AND tempo_finalizacao >= CURRENT_DATE';
    } else if (periodo === 'semana') {
      whereClause = 'AND tempo_finalizacao >= CURRENT_DATE - INTERVAL \'7 days\'';
    } else if (periodo === 'mes') {
      whereClause = 'AND tempo_finalizacao >= CURRENT_DATE - INTERVAL \'30 days\'';
    }

    // Estatísticas gerais de tempo
    const estatisticasGerais = await query(`
      SELECT 
        COUNT(*) as total_finalizados,
        AVG(tempo_resposta_minutos) as tempo_medio,
        MIN(tempo_resposta_minutos) as tempo_minimo,
        MAX(tempo_resposta_minutos) as tempo_maximo,
        PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY tempo_resposta_minutos) as mediana,
        COUNT(CASE WHEN tempo_resposta_minutos <= 5 THEN 1 END) as ate_5_min,
        COUNT(CASE WHEN tempo_resposta_minutos > 5 AND tempo_resposta_minutos <= 15 THEN 1 END) as de_5_a_15_min,
        COUNT(CASE WHEN tempo_resposta_minutos > 15 AND tempo_resposta_minutos <= 30 THEN 1 END) as de_15_a_30_min,
        COUNT(CASE WHEN tempo_resposta_minutos > 30 THEN 1 END) as acima_30_min
      FROM chamados
      WHERE status = 'finalizado' AND tempo_resposta_minutos IS NOT NULL ${whereClause}
    `);

    // Distribuição por faixas de tempo
    const distribuicao = await query(`
      WITH faixas AS (
        SELECT 
          CASE 
            WHEN tempo_resposta_minutos <= 5 THEN '0-5 min'
            WHEN tempo_resposta_minutos <= 15 THEN '5-15 min'
            WHEN tempo_resposta_minutos <= 30 THEN '15-30 min'
            WHEN tempo_resposta_minutos <= 60 THEN '30-60 min'
            ELSE '60+ min'
          END as faixa_tempo,
          CASE 
            WHEN tempo_resposta_minutos <= 5 THEN 1
            WHEN tempo_resposta_minutos <= 15 THEN 2
            WHEN tempo_resposta_minutos <= 30 THEN 3
            WHEN tempo_resposta_minutos <= 60 THEN 4
            ELSE 5
          END as ordem
        FROM chamados
        WHERE status = 'finalizado' AND tempo_resposta_minutos IS NOT NULL ${whereClause}
      ),
      total_geral AS (
        SELECT COUNT(*) as total FROM faixas
      )
      SELECT 
        faixa_tempo,
        COUNT(*) as quantidade,
        ROUND((COUNT(*) * 100.0 / total_geral.total), 2) as percentual,
        MIN(ordem) as ordem_sort
      FROM faixas, total_geral
      GROUP BY faixa_tempo, total_geral.total
      ORDER BY MIN(ordem)
    `);

    // Evolução do tempo médio por dia
    const evolucaoTempo = await query(`
      SELECT 
        DATE(tempo_finalizacao) as data,
        AVG(tempo_resposta_minutos) as tempo_medio,
        COUNT(*) as total_chamados
      FROM chamados
      WHERE status = 'finalizado' AND tempo_resposta_minutos IS NOT NULL ${whereClause}
      GROUP BY DATE(tempo_finalizacao)
      ORDER BY data
    `);

    res.json({
      estatisticasGerais: estatisticasGerais.rows[0],
      distribuicao: distribuicao.rows,
      evolucaoTempo: evolucaoTempo.rows,
      periodo
    });

  } catch (error) {
    console.error('Erro ao buscar estatísticas de tempo:', error);
    res.status(500).json({
      error: 'Erro interno do servidor'
    });
  }
});

// GET /api/dashboard/relatorio-exportavel - Dados para relatório exportável
router.get('/relatorio-exportavel', authenticateToken, requireTecnicoOrAdmin, async (req, res) => {
  try {
    const { 
      dataInicio, 
      dataFim, 
      salaId, 
      tecnicoId, 
      status,
      prioridade,
      formato = 'json' 
    } = req.query;

    // LOG TEMPORÁRIO - CAPTURAR REQUISIÇÃO
    console.log('\n=== NOVA REQUISIÇÃO RELATÓRIO ===');
    console.log('Timestamp:', new Date().toISOString());
    console.log('Query completa:', JSON.stringify(req.query, null, 2));
    console.log('Prioridade recebida:', `"${prioridade}"`);
    console.log('Tipo da prioridade:', typeof prioridade);
    console.log('===================================');



    let whereConditions = ['1=1'];
    let params = [];
    let paramCount = 0;

    // Filtros
    if (dataInicio) {
      paramCount++;
      whereConditions.push(`c.tempo_abertura >= $${paramCount}`);
      params.push(dataInicio);
    }

    if (dataFim) {
      paramCount++;
      whereConditions.push(`c.tempo_abertura <= $${paramCount}`);
      params.push(dataFim + ' 23:59:59');
    }

    if (salaId) {
      paramCount++;
      whereConditions.push(`c.sala_id = $${paramCount}`);
      params.push(salaId);
    }

    if (tecnicoId) {
      paramCount++;
      whereConditions.push(`c.tecnico_id = $${paramCount}`);
      params.push(tecnicoId);
    }

    if (status) {
      paramCount++;
      whereConditions.push(`c.status = $${paramCount}`);
      params.push(status);
    }

    if (prioridade && prioridade !== '') {
      paramCount++;
      whereConditions.push(`c.prioridade = $${paramCount}`);
      params.push(prioridade);
    }

    const whereClause = 'WHERE ' + whereConditions.join(' AND ');

    // LOG TEMPORÁRIO - MOSTRAR QUERY FINAL
    console.log('\n=== QUERY CONSTRUÍDA ===');
    console.log('whereConditions:', whereConditions);
    console.log('whereClause:', whereClause);
    console.log('params:', params);
    console.log('========================');

    // Dados detalhados dos chamados
    const chamados = await query(`
      SELECT 
        c.id,
        c.titulo,
        c.status,
        c.prioridade,
        c.descricao,
        c.observacoes,
        c.tempo_abertura,
        c.tempo_atendimento,
        c.tempo_finalizacao,
        c.tempo_resposta_minutos,
        c.updated_at,
        s.numero as sala_numero,
        s.nome as sala_nome,
        u.nome as tecnico_nome,
        u.email as tecnico_email,
        us.nome as solicitante_nome,
        us.email as solicitante_email
      FROM chamados c
      LEFT JOIN salas s ON c.sala_id = s.id
      LEFT JOIN usuarios u ON c.tecnico_id = u.id
      LEFT JOIN usuarios us ON c.usuario_id = us.id
      ${whereClause}
      ORDER BY c.tempo_abertura DESC
    `, params);

    // Estatísticas do período
    const estatisticas = await query(`
      SELECT 
        COUNT(*) as total_chamados,
        COUNT(CASE WHEN status = 'aberto' THEN 1 END) as abertos,
        COUNT(CASE WHEN status = 'em_atendimento' THEN 1 END) as em_atendimento,
        COUNT(CASE WHEN status = 'finalizado' THEN 1 END) as finalizados,
        COUNT(CASE WHEN prioridade = 'urgente' THEN 1 END) as urgentes,
        AVG(tempo_resposta_minutos) as tempo_medio_resposta,
        MIN(tempo_resposta_minutos) as tempo_min_resposta,
        MAX(tempo_resposta_minutos) as tempo_max_resposta
      FROM chamados c
      ${whereClause}
    `, params);

    const relatorio = {
      parametros: {
        dataInicio,
        dataFim,
        salaId,
        tecnicoId,
        status
      },
      estatisticas: estatisticas.rows[0],
      chamados: chamados.rows,
      geradoEm: new Date().toISOString(),
      totalRegistros: chamados.rows.length
    };

    res.json(relatorio);

  } catch (error) {
    console.error('Erro ao gerar relatório exportável:', error);
    res.status(500).json({
      error: 'Erro interno do servidor'
    });
  }
});

// GET /api/dashboard/alertas - Alertas e notificações
router.get('/alertas', authenticateToken, requireTecnicoOrAdmin, async (req, res) => {
  try {
    // Chamados urgentes
    const chamadosUrgentes = await query(`
      SELECT 
        c.id,
        c.tempo_abertura,
        s.numero as sala_numero,
        s.nome as sala_nome,
        EXTRACT(EPOCH FROM (NOW() - c.tempo_abertura)) / 60 as minutos_aberto
      FROM chamados c
      LEFT JOIN salas s ON c.sala_id = s.id
      WHERE c.status = 'aberto' AND c.prioridade = 'urgente'
      ORDER BY c.tempo_abertura
    `);

    // Salas com muitos chamados recentes
    const salasProblematicas = await query(`
      SELECT 
        s.numero,
        s.nome,
        COUNT(c.id) as chamados_ultimas_24h
      FROM salas s
      LEFT JOIN chamados c ON s.id = c.sala_id 
        AND c.tempo_abertura >= NOW() - INTERVAL '24 hours'
      WHERE s.ativo = true
      GROUP BY s.id, s.numero, s.nome
      HAVING COUNT(c.id) >= 3
      ORDER BY chamados_ultimas_24h DESC
    `);

    // Técnicos sobrecarregados
    const tecnicosSobrecarregados = await query(`
      SELECT 
        u.nome,
        COUNT(c.id) as chamados_em_atendimento
      FROM usuarios u
      LEFT JOIN chamados c ON u.id = c.tecnico_id 
        AND c.status = 'em_atendimento'
      WHERE u.tipo = 'tecnico_apoio' AND u.ativo = true
      GROUP BY u.id, u.nome
      HAVING COUNT(c.id) >= 3
      ORDER BY chamados_em_atendimento DESC
    `);

    res.json({
      chamadosUrgentes: chamadosUrgentes.rows,
      salasProblematicas: salasProblematicas.rows,
      tecnicosSobrecarregados: tecnicosSobrecarregados.rows,
      totalAlertas: chamadosUrgentes.rows.length + salasProblematicas.rows.length + tecnicosSobrecarregados.rows.length
    });

  } catch (error) {
    console.error('Erro ao buscar alertas:', error);
    res.status(500).json({
      error: 'Erro interno do servidor'
    });
  }
});



// GET /api/dashboard/exportar-relatorio - Exportar relatórios em diferentes formatos
router.get('/exportar-relatorio', authenticateToken, requireTecnicoOrAdmin, async (req, res) => {
  try {
    const { tipo, formato = 'xlsx', ...filtros } = req.query;
    const XLSX = require('xlsx');

    let dados = {};
    let filename = `relatorio_${tipo}_${new Date().toISOString().split('T')[0]}`;



    // Buscar dados para todas as sheets com filtros
     const overview = await Dashboard.obterEstatisticasGerais(filtros);
    
    // 1. Buscar dados para "Salas Geral" - todas as salas com número de chamados (com filtros)
    let salasGeralConditions = '';
    let salasGeralParams = [];
    let salasParamIndex = 1;

    if (filtros.data_inicio) {
      salasGeralConditions += ` AND DATE(c.tempo_abertura) >= $${salasParamIndex}`;
      salasGeralParams.push(filtros.data_inicio);
      salasParamIndex++;
    }

    if (filtros.data_fim) {
      salasGeralConditions += ` AND DATE(c.tempo_abertura) <= $${salasParamIndex}`;
      salasGeralParams.push(filtros.data_fim);
      salasParamIndex++;
    }

    if (filtros.status) {
      salasGeralConditions += ` AND c.status = $${salasParamIndex}`;
      salasGeralParams.push(filtros.status);
      salasParamIndex++;
    }

    if (filtros.prioridade) {
      salasGeralConditions += ` AND c.prioridade = $${salasParamIndex}`;
      salasGeralParams.push(filtros.prioridade);
      salasParamIndex++;
    }

    if (filtros.tecnico_id) {
      salasGeralConditions += ` AND c.tecnico_id = $${salasParamIndex}`;
      salasGeralParams.push(filtros.tecnico_id);
      salasParamIndex++;
    }

    const salasGeralQuery = `
      SELECT 
        s.numero,
        s.nome,
        s.capacidade,
        COUNT(c.id) as total_chamados,
        COUNT(CASE WHEN c.status = 'aberto' THEN 1 END) as chamados_abertos,
        COUNT(CASE WHEN c.status = 'em_atendimento' THEN 1 END) as chamados_em_atendimento,
        COUNT(CASE WHEN c.status = 'finalizado' THEN 1 END) as chamados_finalizados,
        AVG(CASE WHEN c.tempo_resposta_minutos IS NOT NULL THEN c.tempo_resposta_minutos END) as tempo_medio_resposta
      FROM salas s
      LEFT JOIN chamados c ON s.id = c.sala_id AND c.ativo = true${salasGeralConditions}
      WHERE s.ativo = true
      ${filtros.sala_id ? `AND s.id = $${salasParamIndex}` : ''}
      GROUP BY s.id, s.numero, s.nome, s.capacidade
      ORDER BY s.numero
    `;
    
    if (filtros.sala_id) {
      salasGeralParams.push(filtros.sala_id);
    }
    
    const salasGeral = await query(salasGeralQuery, salasGeralParams);

    // 2. Buscar dados detalhados dos chamados por sala (com filtros)
    let chamadosConditions = 'WHERE c.ativo = true AND s.ativo = true';
    let chamadosParams = [];
    let chamadosParamIndex = 1;

    if (filtros.data_inicio) {
      chamadosConditions += ` AND DATE(c.tempo_abertura) >= $${chamadosParamIndex}`;
      chamadosParams.push(filtros.data_inicio);
      chamadosParamIndex++;
    }

    if (filtros.data_fim) {
      chamadosConditions += ` AND DATE(c.tempo_abertura) <= $${chamadosParamIndex}`;
      chamadosParams.push(filtros.data_fim);
      chamadosParamIndex++;
    }

    if (filtros.sala_id) {
      chamadosConditions += ` AND c.sala_id = $${chamadosParamIndex}`;
      chamadosParams.push(filtros.sala_id);
      chamadosParamIndex++;
    }

    if (filtros.tecnico_id) {
      chamadosConditions += ` AND c.tecnico_id = $${chamadosParamIndex}`;
      chamadosParams.push(filtros.tecnico_id);
      chamadosParamIndex++;
    }

    if (filtros.status) {
      chamadosConditions += ` AND c.status = $${chamadosParamIndex}`;
      chamadosParams.push(filtros.status);
      chamadosParamIndex++;
    }

    if (filtros.prioridade) {
      chamadosConditions += ` AND c.prioridade = $${chamadosParamIndex}`;
      chamadosParams.push(filtros.prioridade);
      chamadosParamIndex++;
    }

    const chamadosDetalhadosQuery = `
      SELECT 
        s.numero as sala_numero,
        s.nome as sala_nome,
        c.numero as chamado_numero,
        c.titulo,
        c.categoria,
        c.status,
        c.prioridade,
        c.descricao,
        c.observacoes,
        c.tempo_abertura,
        c.tempo_atendimento,
        c.tempo_finalizacao,
        c.tempo_resposta_minutos,
        c.solicitante,
        u_criador.nome as usuario_criador,
        u_tecnico.nome as tecnico_responsavel
      FROM chamados c
      LEFT JOIN salas s ON c.sala_id = s.id
      LEFT JOIN usuarios u_criador ON c.usuario_id = u_criador.id
      LEFT JOIN usuarios u_tecnico ON c.tecnico_id = u_tecnico.id
      ${chamadosConditions}
      ORDER BY s.numero, c.tempo_abertura DESC
    `;
    const chamadosDetalhados = await query(chamadosDetalhadosQuery, chamadosParams);

    switch (tipo) {
      case 'completo':
        dados = { overview, salasGeral: salasGeral.rows, chamadosDetalhados: chamadosDetalhados.rows, tipo: 'Relatório Completo' };
        break;
      
      case 'ranking_salas':
        // Buscar ranking específico com filtros
        let rankingConditions = '';
        let rankingParams = [];
        let rankingParamIndex = 1;

        if (filtros.data_inicio) {
          rankingConditions += ` AND DATE(c.tempo_abertura) >= $${rankingParamIndex}`;
          rankingParams.push(filtros.data_inicio);
          rankingParamIndex++;
        }

        if (filtros.data_fim) {
          rankingConditions += ` AND DATE(c.tempo_abertura) <= $${rankingParamIndex}`;
          rankingParams.push(filtros.data_fim);
          rankingParamIndex++;
        }

        if (filtros.tecnico_id) {
          rankingConditions += ` AND c.tecnico_id = $${rankingParamIndex}`;
          rankingParams.push(filtros.tecnico_id);
          rankingParamIndex++;
        }

        if (filtros.status) {
          rankingConditions += ` AND c.status = $${rankingParamIndex}`;
          rankingParams.push(filtros.status);
          rankingParamIndex++;
        }

        if (filtros.prioridade) {
          rankingConditions += ` AND c.prioridade = $${rankingParamIndex}`;
          rankingParams.push(filtros.prioridade);
          rankingParamIndex++;
        }

        let salaWhereCondition = '';
        if (filtros.sala_id) {
          salaWhereCondition = ` AND s.id = $${rankingParamIndex}`;
          rankingParams.push(filtros.sala_id);
          rankingParamIndex++;
        }

        const rankingSalasQuery = `
          SELECT 
            s.nome as sala,
            COUNT(c.id) as total_chamados,
            COUNT(CASE WHEN c.status = 'finalizado' THEN 1 END) as finalizados,
            AVG(CASE WHEN c.tempo_resposta_minutos IS NOT NULL THEN c.tempo_resposta_minutos END) as tempo_medio
          FROM salas s
          LEFT JOIN chamados c ON s.id = c.sala_id AND c.ativo = true ${rankingConditions}
          WHERE s.ativo = true${salaWhereCondition}
          GROUP BY s.id, s.nome
          ORDER BY total_chamados DESC
          LIMIT 10
        `;
        const rankingSalas = await query(rankingSalasQuery, rankingParams);
        dados = { ranking: rankingSalas.rows, salasGeral: salasGeral.rows, chamadosDetalhados: chamadosDetalhados.rows, tipo: 'Ranking de Salas' };
        break;
      
      case 'recorrencia':
        // Buscar relatório de recorrência com filtros
        let recorrenciaConditions = '';
        let recorrenciaParams = [];
        let recorrenciaParamIndex = 1;

        if (filtros.data_inicio) {
          recorrenciaConditions += ` AND DATE(c.tempo_abertura) >= $${recorrenciaParamIndex}`;
          recorrenciaParams.push(filtros.data_inicio);
          recorrenciaParamIndex++;
        }

        if (filtros.data_fim) {
          recorrenciaConditions += ` AND DATE(c.tempo_abertura) <= $${recorrenciaParamIndex}`;
          recorrenciaParams.push(filtros.data_fim);
          recorrenciaParamIndex++;
        }

        if (filtros.tecnico_id) {
          recorrenciaConditions += ` AND c.tecnico_id = $${recorrenciaParamIndex}`;
          recorrenciaParams.push(filtros.tecnico_id);
          recorrenciaParamIndex++;
        }

        if (filtros.status) {
          recorrenciaConditions += ` AND c.status = $${recorrenciaParamIndex}`;
          recorrenciaParams.push(filtros.status);
          recorrenciaParamIndex++;
        }

        if (filtros.prioridade) {
          recorrenciaConditions += ` AND c.prioridade = $${recorrenciaParamIndex}`;
          recorrenciaParams.push(filtros.prioridade);
          recorrenciaParamIndex++;
        }

        let salaWhereConditionRec = '';
        if (filtros.sala_id) {
          salaWhereConditionRec = ` AND s.id = $${recorrenciaParamIndex}`;
          recorrenciaParams.push(filtros.sala_id);
          recorrenciaParamIndex++;
        }

        const recorrenciaQuery = `
          SELECT 
            s.nome as sala,
            COUNT(c.id) as total_chamados,
            COUNT(DISTINCT DATE(c.tempo_abertura)) as dias_com_chamados,
            ROUND(COUNT(c.id)::numeric / NULLIF(COUNT(DISTINCT DATE(c.tempo_abertura)), 0), 2) as media_por_dia
          FROM salas s
          LEFT JOIN chamados c ON s.id = c.sala_id AND c.ativo = true ${recorrenciaConditions}
          WHERE s.ativo = true${salaWhereConditionRec}
          GROUP BY s.id, s.nome
          HAVING COUNT(c.id) >= 3
          ORDER BY total_chamados DESC
          LIMIT 10
        `;
        const recorrencia = await query(recorrenciaQuery, recorrenciaParams);
        dados = { recorrencia: recorrencia.rows, salasGeral: salasGeral.rows, chamadosDetalhados: chamadosDetalhados.rows, tipo: 'Relatório de Recorrência' };
        break;
      
      default:
        return res.status(400).json({ error: 'Tipo de relatório inválido' });
    }

    if (formato === 'json') {
      res.json(dados);
    } else if (formato === 'xlsx') {
      // Criar workbook
      const workbook = XLSX.utils.book_new();

      // 1. SHEET: Relatório Geral (dados principais)
      let relatorioGeralData = [];
      
      if (tipo === 'completo') {
        relatorioGeralData = [
          ['Relatório Geral do Dashboard'],
          ['Gerado em:', new Date().toLocaleString('pt-BR')],
          [''],
          ['Métrica', 'Valor'],
          ['Total de Chamados', overview.total_chamados || 0],
          ['Chamados Abertos', overview.chamados_abertos || 0],
          ['Chamados em Atendimento', overview.chamados_em_atendimento || 0],
          ['Chamados Finalizados', overview.chamados_finalizados || 0],
          ['Tempo Médio de Resposta (min)', overview.tempo_medio_resposta || 0],
          ['Taxa de Resolução (%)', overview.taxa_resolucao || 0]
        ];
      } else if (tipo === 'ranking_salas') {
        relatorioGeralData = [
          ['Ranking de Salas - Últimos 7 dias'],
          ['Gerado em:', new Date().toLocaleString('pt-BR')],
          [''],
          ['Posição', 'Sala', 'Total de Chamados', 'Finalizados', 'Tempo Médio (min)']
        ];
        
        dados.ranking.forEach((sala, index) => {
          relatorioGeralData.push([
            index + 1,
            sala.sala,
            sala.total_chamados || 0,
            sala.finalizados || 0,
            sala.tempo_medio ? Math.round(sala.tempo_medio) : 0
          ]);
        });
      } else if (tipo === 'recorrencia') {
        relatorioGeralData = [
          ['Relatório de Recorrência - Últimos 7 dias'],
          ['Gerado em:', new Date().toLocaleString('pt-BR')],
          [''],
          ['Sala', 'Total de Chamados', 'Dias com Chamados', 'Média por Dia']
        ];
        
        dados.recorrencia.forEach((item) => {
          relatorioGeralData.push([
            item.sala,
            item.total_chamados || 0,
            item.dias_com_chamados || 0,
            item.media_por_dia || 0
          ]);
        });
      }

      const wsRelatorioGeral = XLSX.utils.aoa_to_sheet(relatorioGeralData);
      XLSX.utils.book_append_sheet(workbook, wsRelatorioGeral, 'Relatório Geral');

      // 2. SHEET: Salas Geral
      const salasGeralData = [
        ['Relatório de Todas as Salas'],
        ['Gerado em:', new Date().toLocaleString('pt-BR')],
        [''],
        ['Número', 'Nome', 'Total Chamados', 'Abertos', 'Em Atendimento', 'Finalizados', 'Tempo Médio (min)']
      ];

      salasGeral.rows.forEach((sala) => {
        salasGeralData.push([
          sala.numero || '',
          sala.nome || '',
          sala.total_chamados || 0,
          sala.chamados_abertos || 0,
          sala.chamados_em_atendimento || 0,
          sala.chamados_finalizados || 0,
          sala.tempo_medio_resposta ? Math.round(sala.tempo_medio_resposta) : 0
        ]);
      });

      const wsSalasGeral = XLSX.utils.aoa_to_sheet(salasGeralData);
      XLSX.utils.book_append_sheet(workbook, wsSalasGeral, 'Salas Geral');

      // 3. SHEET: Chamados Detalhados por Sala
      const chamadosDetalhadosData = [
        ['Chamados Detalhados por Sala'],
        ['Gerado em:', new Date().toLocaleString('pt-BR')],
        [''],
        ['Sala Nº', 'Sala Nome', 'Chamado Nº', 'Título', 'Categoria', 'Status', 'Prioridade', 'Descrição', 'Observações', 'Data Abertura', 'Data Atendimento', 'Data Finalização', 'Tempo Resolução (min)', 'Solicitante', 'Usuário Criador', 'Técnico Responsável']
      ];

      chamadosDetalhados.rows.forEach((chamado) => {
        chamadosDetalhadosData.push([
          chamado.sala_numero || '',
          chamado.sala_nome || '',
          chamado.chamado_numero || '',
          chamado.titulo || '',
          chamado.categoria || '',
          chamado.status || '',
          chamado.prioridade || '',
          chamado.descricao || '',
          chamado.observacoes || '',
          chamado.tempo_abertura ? new Date(chamado.tempo_abertura).toLocaleString('pt-BR') : '',
          chamado.tempo_atendimento ? new Date(chamado.tempo_atendimento).toLocaleString('pt-BR') : '',
          chamado.tempo_finalizacao ? new Date(chamado.tempo_finalizacao).toLocaleString('pt-BR') : '',
          chamado.tempo_resposta_minutos || '',
          chamado.solicitante || '',
          chamado.usuario_criador || '',
          chamado.tecnico_responsavel || ''
        ]);
      });

      const wsChamadosDetalhados = XLSX.utils.aoa_to_sheet(chamadosDetalhadosData);
      XLSX.utils.book_append_sheet(workbook, wsChamadosDetalhados, 'Chamados Detalhados');

      // Ajustar largura das colunas para todas as sheets
      [wsRelatorioGeral, wsSalasGeral, wsChamadosDetalhados].forEach((ws, index) => {
        const data = index === 0 ? relatorioGeralData : 
                     index === 1 ? salasGeralData : chamadosDetalhadosData;
        
        if (data.length > 0) {
          const colWidths = data[0].map((_, colIndex) => {
            const maxLength = Math.max(
              ...data.map(row => 
                row[colIndex] ? row[colIndex].toString().length : 0
              )
            );
            return { wch: Math.min(Math.max(maxLength + 2, 10), 50) };
          });
          ws['!cols'] = colWidths;
        }
      });
      
      // Gerar buffer do arquivo Excel
      const excelBuffer = XLSX.write(workbook, { 
        type: 'buffer', 
        bookType: 'xlsx' 
      });
      
      // Configurar headers para download
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
      res.setHeader('Content-Length', excelBuffer.length);
      
      // Enviar arquivo
      res.send(excelBuffer);
    } else if (formato === 'pdf') {
      const PDFDocument = require('pdfkit');
      const doc = new PDFDocument({ margin: 50 });
      
      // Configurar headers para PDF
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
      
      // Pipe do documento para a resposta
      doc.pipe(res);
      
      // Título do relatório
      doc.fontSize(20).text(`Relatório: ${dados.tipo}`, { align: 'center' });
      doc.fontSize(12).text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, { align: 'center' });
      doc.moveDown(2);
      
      if (tipo === 'completo') {
        // Seção Overview
        doc.fontSize(16).text('Estatísticas Gerais', { underline: true });
        doc.moveDown();
        doc.fontSize(12);
        doc.text(`Total de Chamados: ${overview.total_chamados || 0}`);
        doc.text(`Chamados Abertos: ${overview.chamados_abertos || 0}`);
        doc.text(`Chamados em Atendimento: ${overview.chamados_em_atendimento || 0}`);
        doc.text(`Chamados Finalizados: ${overview.chamados_finalizados || 0}`);
        doc.text(`Tempo Médio de Resposta: ${overview.tempo_medio_resposta || 0} minutos`);
        doc.text(`Taxa de Resolução: ${overview.taxa_resolucao || 0}%`);
        doc.moveDown(2);
        
      } else if (tipo === 'ranking_salas') {
        // Seção Ranking
        doc.fontSize(16).text('Ranking de Salas - Últimos 7 dias', { underline: true });
        doc.moveDown();
        doc.fontSize(12);
        
        dados.ranking.forEach((sala, index) => {
          doc.text(`${index + 1}. ${sala.sala}`);
          doc.text(`   Total de Chamados: ${sala.total_chamados || 0}`);
          doc.text(`   Finalizados: ${sala.finalizados || 0}`);
          doc.text(`   Tempo Médio: ${sala.tempo_medio ? Math.round(sala.tempo_medio) : 0} min`);
          doc.moveDown();
        });
        
      } else if (tipo === 'recorrencia') {
        // Seção Recorrência
        doc.fontSize(16).text('Relatório de Recorrência - Últimos 7 dias', { underline: true });
        doc.moveDown();
        doc.fontSize(12);
        
        dados.recorrencia.forEach((item) => {
          doc.text(`Sala: ${item.sala}`);
          doc.text(`   Total de Chamados: ${item.total_chamados || 0}`);
          doc.text(`   Dias com Chamados: ${item.dias_com_chamados || 0}`);
          doc.text(`   Média por Dia: ${item.media_por_dia || 0}`);
          doc.moveDown();
        });
      }
      
      // Seção Resumo de Salas (limitado para não sobrecarregar o PDF)
      doc.addPage();
      doc.fontSize(16).text('Resumo das Salas (Top 10)', { underline: true });
      doc.moveDown();
      doc.fontSize(10);
      
      const topSalas = salasGeral.rows.slice(0, 10);
      topSalas.forEach((sala) => {
        doc.text(`Sala ${sala.numero} - ${sala.nome}`);
        doc.text(`   Capacidade: ${sala.capacidade || 'N/A'}`);
        doc.text(`   Chamados: ${sala.total_chamados || 0} (${sala.chamados_abertos || 0} abertos, ${sala.chamados_finalizados || 0} finalizados)`);
        doc.moveDown(0.5);
      });
      
      // Finalizar o documento
      doc.end();
      
    } else {
      // Para outros formatos, retornar JSON
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.json"`);
      res.json(dados);
    }

  } catch (error) {
    console.error('Erro ao exportar relatório:', error);
    res.status(500).json({
      error: 'Erro interno do servidor'
    });
  }
});

module.exports = router;
