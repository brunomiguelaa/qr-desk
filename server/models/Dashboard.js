const db = require('../config/database');

class Dashboard {
  // Obter estatísticas gerais do dashboard
  static async obterEstatisticasGerais(filtros = {}) {
    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    // Aplicar filtros de data
    if (filtros.data_inicio) {
      whereClause += ` AND DATE(c.tempo_abertura) >= $${paramIndex}`;
      params.push(filtros.data_inicio);
      paramIndex++;
    }

    if (filtros.data_fim) {
      whereClause += ` AND DATE(c.tempo_abertura) <= $${paramIndex}`;
      params.push(filtros.data_fim);
      paramIndex++;
    }

    const query = `
      SELECT 
        -- Estatísticas de chamados
        COUNT(c.id) as total_chamados,
        COUNT(CASE WHEN c.status = 'aberto' THEN 1 END) as chamados_abertos,
        COUNT(CASE WHEN c.status = 'em_atendimento' THEN 1 END) as chamados_em_atendimento,
        COUNT(CASE WHEN c.status = 'finalizado' THEN 1 END) as chamados_finalizados,
        COUNT(CASE WHEN c.prioridade = 'urgente' THEN 1 END) as chamados_urgentes,
        
        -- Tempos médios
        AVG(CASE 
          WHEN c.status = 'finalizado' AND c.tempo_finalizacao IS NOT NULL AND c.tempo_atendimento IS NOT NULL
          THEN EXTRACT(EPOCH FROM (c.tempo_finalizacao - c.tempo_atendimento))/60
        END) as tempo_medio_resolucao,
        
        AVG(CASE 
          WHEN c.tempo_atendimento IS NOT NULL
          THEN EXTRACT(EPOCH FROM (c.tempo_atendimento - c.tempo_abertura))/60
        END) as tempo_medio_resposta,
        
        -- Estatísticas de salas
        COUNT(DISTINCT s.id) as total_salas_ativas,
        COUNT(DISTINCT CASE WHEN c.id IS NOT NULL THEN s.id END) as salas_com_chamados,
        
        -- Estatísticas de técnicos
        COUNT(DISTINCT u.id) as total_tecnicos,
        COUNT(DISTINCT c.tecnico_id) as tecnicos_ativos
        
      FROM chamados c
      LEFT JOIN salas s ON c.sala_id = s.id
      LEFT JOIN usuarios u ON u.tipo = 'tecnico_apoio' AND u.ativo = true
      ${whereClause}
    `;

    try {
      const result = await db.query(query, params);
      const stats = result.rows[0];

      // Calcular percentuais
      const totalChamados = stats.total_chamados || 0;
      
      return {
        ...stats,
        percentual_finalizados: totalChamados > 0 ? 
          ((stats.chamados_finalizados / totalChamados) * 100).toFixed(1) : 0,
        percentual_urgentes: totalChamados > 0 ? 
          ((stats.chamados_urgentes / totalChamados) * 100).toFixed(1) : 0,
        tempo_medio_resolucao: Math.round(stats.tempo_medio_resolucao || 0),
        tempo_medio_resposta: Math.round(stats.tempo_medio_resposta || 0)
      };
    } catch (error) {
      console.error('Erro ao obter estatísticas gerais:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Obter chamados por categoria
  static async obterChamadosPorCategoria(filtros = {}) {
    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (filtros.data_inicio) {
      whereClause += ` AND DATE(tempo_abertura) >= $${paramIndex}`;
      params.push(filtros.data_inicio);
      paramIndex++;
    }

    if (filtros.data_fim) {
      whereClause += ` AND DATE(tempo_abertura) <= $${paramIndex}`;
      params.push(filtros.data_fim);
      paramIndex++;
    }

    const query = `
      SELECT 
        categoria,
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'finalizado' THEN 1 END) as finalizados,
        COUNT(CASE WHEN prioridade = 'urgente' THEN 1 END) as urgentes,
        AVG(CASE 
          WHEN status = 'finalizado' AND finalizado_em IS NOT NULL AND assumido_em IS NOT NULL
          THEN EXTRACT(EPOCH FROM (finalizado_em - assumido_em))/60
        END) as tempo_medio_resolucao
      FROM chamados 
      ${whereClause}
      GROUP BY categoria
      ORDER BY total DESC
    `;

    try {
      const result = await db.query(query, params);
      return result.rows.map(row => ({
        ...row,
        tempo_medio_resolucao: Math.round(row.tempo_medio_resolucao || 0),
        percentual_finalizados: row.total > 0 ? 
          ((row.finalizados / row.total) * 100).toFixed(1) : 0
      }));
    } catch (error) {
      console.error('Erro ao obter chamados por categoria:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Obter chamados por período (últimos 7 dias)
  static async obterChamadosPorPeriodo(dias = 7) {
    const query = `
      SELECT 
        DATE(tempo_abertura) as data,
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'finalizado' THEN 1 END) as finalizados,
        COUNT(CASE WHEN prioridade = 'urgente' THEN 1 END) as urgentes
      FROM chamados 
      WHERE tempo_abertura >= CURRENT_DATE - INTERVAL '$1 days'
      GROUP BY DATE(tempo_abertura)
      ORDER BY data ASC
    `;

    try {
      const result = await db.query(query, [dias]);
      
      // Preencher dias sem chamados
      const resultado = [];
      const hoje = new Date();
      
      for (let i = dias - 1; i >= 0; i--) {
        const data = new Date(hoje);
        data.setDate(data.getDate() - i);
        const dataStr = data.toISOString().split('T')[0];
        
        const dadosDia = result.rows.find(row => row.data === dataStr) || {
          data: dataStr,
          total: 0,
          finalizados: 0,
          urgentes: 0
        };
        
        resultado.push(dadosDia);
      }
      
      return resultado;
    } catch (error) {
      console.error('Erro ao obter chamados por período:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Obter performance dos técnicos
  static async obterPerformanceTecnicos(filtros = {}) {
    let whereClause = 'WHERE c.tecnico_id IS NOT NULL';
    const params = [];
    let paramIndex = 1;

    if (filtros.data_inicio) {
      whereClause += ` AND DATE(c.tempo_abertura) >= $${paramIndex}`;
      params.push(filtros.data_inicio);
      paramIndex++;
    }

    if (filtros.data_fim) {
      whereClause += ` AND DATE(c.tempo_abertura) <= $${paramIndex}`;
      params.push(filtros.data_fim);
      paramIndex++;
    }

    const query = `
      SELECT 
        u.id,
        u.nome,
        u.email,
        COUNT(c.id) as total_chamados,
        COUNT(CASE WHEN c.status = 'finalizado' THEN 1 END) as chamados_finalizados,
        COUNT(CASE WHEN c.status = 'em_atendimento' THEN 1 END) as chamados_em_atendimento,
        AVG(CASE 
          WHEN c.status = 'finalizado' AND c.finalizado_em IS NOT NULL AND c.assumido_em IS NOT NULL
          THEN EXTRACT(EPOCH FROM (c.finalizado_em - c.assumido_em))/60
        END) as tempo_medio_resolucao,
        AVG(CASE 
          WHEN c.assumido_em IS NOT NULL
          THEN EXTRACT(EPOCH FROM (c.assumido_em - c.tempo_abertura))/60
        END) as tempo_medio_resposta
      FROM usuarios u
      LEFT JOIN chamados c ON u.id = c.tecnico_id ${whereClause.replace('WHERE c.tecnico_id IS NOT NULL', '')}
      WHERE u.tipo = 'tecnico' AND u.ativo = true
      GROUP BY u.id, u.nome, u.email
      ORDER BY total_chamados DESC
    `;

    try {
      const result = await db.query(query, params);
      return result.rows.map(row => ({
        ...row,
        tempo_medio_resolucao: Math.round(row.tempo_medio_resolucao || 0),
        tempo_medio_resposta: Math.round(row.tempo_medio_resposta || 0),
        percentual_finalizados: row.total_chamados > 0 ? 
          ((row.chamados_finalizados / row.total_chamados) * 100).toFixed(1) : 0
      }));
    } catch (error) {
      console.error('Erro ao obter performance dos técnicos:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Obter salas mais problemáticas
  static async obterSalasProblematicas(filtros = {}) {
    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (filtros.data_inicio) {
      whereClause += ` AND DATE(c.tempo_abertura) >= $${paramIndex}`;
      params.push(filtros.data_inicio);
      paramIndex++;
    }

    if (filtros.data_fim) {
      whereClause += ` AND DATE(c.tempo_abertura) <= $${paramIndex}`;
      params.push(filtros.data_fim);
      paramIndex++;
    }

    const query = `
      SELECT 
        s.id,
        s.numero,
        s.nome,
        COUNT(c.id) as total_chamados,
        COUNT(CASE WHEN c.status = 'finalizado' THEN 1 END) as chamados_finalizados,
        COUNT(CASE WHEN c.prioridade = 'urgente' THEN 1 END) as chamados_urgentes,
        AVG(CASE 
          WHEN c.status = 'finalizado' AND c.finalizado_em IS NOT NULL AND c.assumido_em IS NOT NULL
          THEN EXTRACT(EPOCH FROM (c.finalizado_em - c.assumido_em))/60
        END) as tempo_medio_resolucao,
        MAX(c.tempo_abertura) as ultimo_chamado
      FROM salas s
      LEFT JOIN chamados c ON s.id = c.sala_id ${whereClause.replace('WHERE 1=1', '')}
      WHERE s.ativo = true
      GROUP BY s.id, s.numero, s.nome
      HAVING COUNT(c.id) > 0
      ORDER BY total_chamados DESC, chamados_urgentes DESC
      LIMIT 10
    `;

    try {
      const result = await db.query(query, params);
      return result.rows.map(row => ({
        ...row,
        tempo_medio_resolucao: Math.round(row.tempo_medio_resolucao || 0),
        percentual_finalizados: row.total_chamados > 0 ? 
          ((row.chamados_finalizados / row.total_chamados) * 100).toFixed(1) : 0
      }));
    } catch (error) {
      console.error('Erro ao obter salas problemáticas:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Obter chamados recentes
  static async obterChamadosRecentes(limite = 10) {
    const query = `
      SELECT 
        c.*,
        s.numero as sala_numero,
        s.nome as sala_nome,
        u.nome as tecnico_nome
      FROM chamados c
      LEFT JOIN salas s ON c.sala_id = s.id
      LEFT JOIN usuarios u ON c.tecnico_id = u.id
      ORDER BY c.tempo_abertura DESC
      LIMIT $1
    `;

    try {
      const result = await db.query(query, [limite]);
      return result.rows.map(row => ({
        id: row.id,
        sala_numero: row.sala_numero,
        sala_nome: row.sala_nome,
        professor_nome: row.professor_nome,
        descricao: row.descricao,
        categoria: row.categoria,
        prioridade: row.prioridade,
        status: row.status,
        tecnico_nome: row.tecnico_nome,
        criado_em: row.criado_em,
        tempo_decorrido: this.calcularTempoDecorrido(row.criado_em)
      }));
    } catch (error) {
      console.error('Erro ao obter chamados recentes:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Obter alertas do sistema
  static async obterAlertas() {
    const alertas = [];

    try {
      // Chamados urgentes não atendidos
      const resultUrgentes = await db.query(`
        SELECT COUNT(*) as total 
        FROM chamados 
        WHERE prioridade = 'urgente' AND status = 'aberto'
      `);

      if (resultUrgentes.rows[0].total > 0) {
        alertas.push({
          tipo: 'urgente',
          titulo: 'Chamados Urgentes',
          mensagem: `${resultUrgentes.rows[0].total} chamado(s) urgente(s) aguardando atendimento`,
          count: resultUrgentes.rows[0].total
        });
      }

      // Chamados antigos sem atendimento (mais de 2 horas)
      const resultAntigos = await db.query(`
        SELECT COUNT(*) as total 
        FROM chamados 
        WHERE status = 'aberto' 
        AND tempo_abertura < NOW() - INTERVAL '2 hours'
      `);

      if (resultAntigos.rows[0].total > 0) {
        alertas.push({
          tipo: 'warning',
          titulo: 'Chamados Antigos',
          mensagem: `${resultAntigos.rows[0].total} chamado(s) há mais de 2 horas sem atendimento`,
          count: resultAntigos.rows[0].total
        });
      }

      // Técnicos sobrecarregados (mais de 5 chamados em atendimento)
      const resultSobrecarregados = await db.query(`
        SELECT u.nome, COUNT(c.id) as total
        FROM usuarios u
        JOIN chamados c ON u.id = c.tecnico_id
        WHERE u.tipo = 'tecnico' AND c.status = 'em_atendimento'
        GROUP BY u.id, u.nome
        HAVING COUNT(c.id) > 5
      `);

      if (resultSobrecarregados.rows.length > 0) {
        alertas.push({
          tipo: 'info',
          titulo: 'Técnicos Sobrecarregados',
          mensagem: `${resultSobrecarregados.rows.length} técnico(s) com mais de 5 chamados em atendimento`,
          detalhes: resultSobrecarregados.rows
        });
      }

      return alertas;
    } catch (error) {
      console.error('Erro ao obter alertas:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Obter dados para gráficos
  static async obterDadosGraficos(tipo, filtros = {}) {
    switch (tipo) {
      case 'chamados_por_hora':
        return await this.obterChamadosPorHora(filtros);
      case 'chamados_por_dia_semana':
        return await this.obterChamadosPorDiaSemana(filtros);
      case 'tempo_resolucao_categoria':
        return await this.obterTempoResolucaoPorCategoria(filtros);
      case 'distribuicao_prioridade':
        return await this.obterDistribuicaoPrioridade(filtros);
      default:
        throw new Error('Tipo de gráfico não suportado');
    }
  }

  // Chamados por hora do dia
  static async obterChamadosPorHora(filtros = {}) {
    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (filtros.data_inicio) {
      whereClause += ` AND DATE(tempo_abertura) >= $${paramIndex}`;
      params.push(filtros.data_inicio);
      paramIndex++;
    }

    if (filtros.data_fim) {
      whereClause += ` AND DATE(tempo_abertura) <= $${paramIndex}`;
      params.push(filtros.data_fim);
      paramIndex++;
    }

    const query = `
      SELECT 
        EXTRACT(HOUR FROM tempo_abertura) as hora,
        COUNT(*) as total
      FROM chamados 
      ${whereClause}
      GROUP BY EXTRACT(HOUR FROM tempo_abertura)
      ORDER BY hora
    `;

    try {
      const result = await db.query(query, params);
      
      // Preencher todas as horas (0-23)
      const resultado = [];
      for (let i = 0; i < 24; i++) {
        const dadosHora = result.rows.find(row => parseInt(row.hora) === i) || { hora: i, total: 0 };
        resultado.push(dadosHora);
      }
      
      return resultado;
    } catch (error) {
      console.error('Erro ao obter chamados por hora:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Chamados por dia da semana
  static async obterChamadosPorDiaSemana(filtros = {}) {
    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (filtros.data_inicio) {
      whereClause += ` AND DATE(tempo_abertura) >= $${paramIndex}`;
      params.push(filtros.data_inicio);
      paramIndex++;
    }

    if (filtros.data_fim) {
      whereClause += ` AND DATE(tempo_abertura) <= $${paramIndex}`;
      params.push(filtros.data_fim);
      paramIndex++;
    }

    const query = `
      SELECT 
        EXTRACT(DOW FROM tempo_abertura) as dia_semana,
        COUNT(*) as total
      FROM chamados 
      ${whereClause}
      GROUP BY EXTRACT(DOW FROM tempo_abertura)
      ORDER BY dia_semana
    `;

    try {
      const result = await db.query(query, params);
      
      const diasSemana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
      
      return result.rows.map(row => ({
        dia: diasSemana[parseInt(row.dia_semana)],
        total: row.total
      }));
    } catch (error) {
      console.error('Erro ao obter chamados por dia da semana:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Tempo de resolução por categoria
  static async obterTempoResolucaoPorCategoria(filtros = {}) {
    let whereClause = 'WHERE status = \'finalizado\' AND finalizado_em IS NOT NULL AND assumido_em IS NOT NULL';
    const params = [];
    let paramIndex = 1;

    if (filtros.data_inicio) {
      whereClause += ` AND DATE(tempo_abertura) >= $${paramIndex}`;
      params.push(filtros.data_inicio);
      paramIndex++;
    }

    if (filtros.data_fim) {
      whereClause += ` AND DATE(tempo_abertura) <= $${paramIndex}`;
      params.push(filtros.data_fim);
      paramIndex++;
    }

    const query = `
      SELECT 
        categoria,
        AVG(EXTRACT(EPOCH FROM (finalizado_em - assumido_em))/60) as tempo_medio,
        MIN(EXTRACT(EPOCH FROM (finalizado_em - assumido_em))/60) as tempo_minimo,
        MAX(EXTRACT(EPOCH FROM (finalizado_em - assumido_em))/60) as tempo_maximo,
        COUNT(*) as total_chamados
      FROM chamados 
      ${whereClause}
      GROUP BY categoria
      ORDER BY tempo_medio DESC
    `;

    try {
      const result = await db.query(query, params);
      return result.rows.map(row => ({
        ...row,
        tempo_medio: Math.round(row.tempo_medio || 0),
        tempo_minimo: Math.round(row.tempo_minimo || 0),
        tempo_maximo: Math.round(row.tempo_maximo || 0)
      }));
    } catch (error) {
      console.error('Erro ao obter tempo de resolução por categoria:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Distribuição de prioridade
  static async obterDistribuicaoPrioridade(filtros = {}) {
    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (filtros.data_inicio) {
      whereClause += ` AND DATE(tempo_abertura) >= $${paramIndex}`;
      params.push(filtros.data_inicio);
      paramIndex++;
    }

    if (filtros.data_fim) {
      whereClause += ` AND DATE(tempo_abertura) <= $${paramIndex}`;
      params.push(filtros.data_fim);
      paramIndex++;
    }

    const query = `
      SELECT 
        prioridade,
        COUNT(*) as total,
        (COUNT(*) * 100.0 / (SELECT COUNT(*) FROM chamados ${whereClause})) as percentual
      FROM chamados 
      ${whereClause}
      GROUP BY prioridade
      ORDER BY total DESC
    `;

    try {
      const result = await db.query(query, [...params, ...params]);
      return result.rows.map(row => ({
        ...row,
        percentual: parseFloat(row.percentual).toFixed(1)
      }));
    } catch (error) {
      console.error('Erro ao obter distribuição de prioridade:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Função auxiliar para calcular tempo decorrido
  static calcularTempoDecorrido(dataInicio) {
    const agora = new Date();
    const inicio = new Date(dataInicio);
    const diferencaMs = agora - inicio;
    const minutos = Math.floor(diferencaMs / (1000 * 60));
    
    if (minutos < 60) {
      return `${minutos}min`;
    } else if (minutos < 1440) {
      const horas = Math.floor(minutos / 60);
      const mins = minutos % 60;
      return `${horas}h ${mins}min`;
    } else {
      const dias = Math.floor(minutos / 1440);
      const horas = Math.floor((minutos % 1440) / 60);
      return `${dias}d ${horas}h`;
    }
  }
}

module.exports = Dashboard;