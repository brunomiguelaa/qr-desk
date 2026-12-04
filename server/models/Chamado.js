const db = require('../config/database');

class Chamado {
  constructor(data) {
    this.id = data.id;
    this.numero = data.numero;
    this.sala_id = data.sala_id;
    this.usuario_id = data.usuario_id;
    this.tecnico_id = data.tecnico_id;
    this.titulo = data.titulo;
    this.categoria = data.categoria;
    this.status = data.status;
    this.prioridade = data.prioridade;
    this.descricao = data.descricao;
    this.solicitante = data.solicitante;
    this.observacoes = data.observacoes;
    this.tempo_abertura = data.tempo_abertura;
    this.tempo_atendimento = data.tempo_atendimento;
    this.tempo_finalizacao = data.tempo_finalizacao;
    this.tempo_resposta_minutos = data.tempo_resposta_minutos;
    this.ativo = data.ativo;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    
    // Campos de JOIN
    this.sala_numero = data.sala_numero;
    this.sala_nome = data.sala_nome;
    this.tecnico_nome = data.tecnico_nome;
    
    // Campos legados para compatibilidade
    this.professor_nome = data.professor_nome;
    this.professor_email = data.professor_email;
    this.criado_em = data.created_at;
    this.assumido_em = data.tempo_atendimento;
    this.finalizado_em = data.tempo_finalizacao;
    this.atualizado_em = data.updated_at;
    this.solucao = data.solucao;
    this.tempo_estimado = data.tempo_estimado;
  }

  // Criar novo chamado
  static async criar(dadosChamado) {
    const { 
      sala_id, titulo, descricao, categoria, prioridade = 'normal', usuario_id, solicitante 
    } = dadosChamado;

    const query = `
      INSERT INTO chamados (
        sala_id, titulo, descricao, categoria, prioridade, status, usuario_id, solicitante, tempo_abertura, created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, 'aberto', $6, $7, NOW(), NOW(), NOW())
      RETURNING id
    `;

    try {
      const result = await db.query(query, [
        sala_id, titulo, descricao, categoria, prioridade, usuario_id, solicitante
      ]);
      return await this.buscarPorId(result.rows[0].id);
    } catch (error) {
      console.error('Erro ao criar chamado:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Buscar chamado por ID
  static async buscarPorId(id) {
    const query = `
      SELECT c.*, 
             s.numero as sala_numero, s.nome as sala_nome,
             u.nome as tecnico_nome
      FROM chamados c
      LEFT JOIN salas s ON c.sala_id = s.id
      LEFT JOIN usuarios u ON c.tecnico_id = u.id
      WHERE c.id = $1
    `;
    
    try {
      const result = await db.query(query, [id]);
      return result.rows.length > 0 ? new Chamado(result.rows[0]) : null;
    } catch (error) {
      console.error('Erro ao buscar chamado por ID:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Listar chamados com filtros
  static async listar(filtros = {}) {
    let query = `
      SELECT c.*, 
             s.numero as sala_numero, s.nome as sala_nome,
             u.nome as tecnico_nome
      FROM chamados c
      LEFT JOIN salas s ON c.sala_id = s.id
      LEFT JOIN usuarios u ON c.tecnico_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    // Aplicar filtros
    if (filtros.status) {
      query += ` AND c.status = $${paramIndex}`;
      params.push(filtros.status);
      paramIndex++;
    }

    if (filtros.prioridade) {
      query += ` AND c.prioridade = $${paramIndex}`;
      params.push(filtros.prioridade);
      paramIndex++;
    }

    if (filtros.sala_id) {
      query += ` AND c.sala_id = $${paramIndex}`;
      params.push(filtros.sala_id);
      paramIndex++;
    }

    if (filtros.tecnico_id) {
      query += ` AND c.tecnico_id = $${paramIndex}`;
      params.push(filtros.tecnico_id);
      paramIndex++;
    }

    if (filtros.categoria) {
      query += ` AND c.categoria = $${paramIndex}`;
      params.push(filtros.categoria);
      paramIndex++;
    }

    if (filtros.data_inicio) {
      query += ` AND DATE(c.created_at) >= $${paramIndex}`;
      params.push(filtros.data_inicio);
      paramIndex++;
    }

    if (filtros.data_fim) {
      query += ` AND DATE(c.created_at) <= $${paramIndex}`;
      params.push(filtros.data_fim);
      paramIndex++;
    }

    if (filtros.busca) {
      query += ` AND (c.descricao ILIKE $${paramIndex} OR c.titulo ILIKE $${paramIndex + 1} OR s.numero ILIKE $${paramIndex + 2})`;
      params.push(`%${filtros.busca}%`, `%${filtros.busca}%`, `%${filtros.busca}%`);
      paramIndex += 3;
    }

    // Ordenação
    const ordenacao = filtros.ordenacao || 'created_at';
    const direcao = filtros.direcao || 'DESC';
    query += ` ORDER BY c.${ordenacao} ${direcao}`;

    // Paginação
    if (filtros.limite) {
      query += ` LIMIT $${paramIndex}`;
      params.push(parseInt(filtros.limite));
      paramIndex++;
      
      if (filtros.offset) {
        query += ` OFFSET $${paramIndex}`;
        params.push(parseInt(filtros.offset));
      }
    }

    try {
      const result = await db.query(query, params);
      return result.rows.map(row => new Chamado(row));
    } catch (error) {
      console.error('Erro ao listar chamados:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Assumir chamado
  static async assumir(id, tecnicoId) {
    // Verificar se chamado existe e está aberto
    const chamado = await this.buscarPorId(id);
    if (!chamado) {
      throw new Error('Chamado não encontrado');
    }

    if (chamado.status !== 'aberto') {
      throw new Error('Chamado não está disponível para assumir');
    }

    const query = `
      UPDATE chamados 
      SET status = 'em_atendimento', 
          tecnico_id = $1, 
          tempo_atendimento = NOW(), 
          updated_at = NOW()
      WHERE id = $2 AND status = 'aberto'
    `;

    try {
      const result = await db.query(query, [tecnicoId, id]);
      if (result.rowCount === 0) {
        throw new Error('Não foi possível assumir o chamado');
      }
      return await this.buscarPorId(id);
    } catch (error) {
      console.error('Erro ao assumir chamado:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Finalizar chamado
  static async finalizar(id, tecnicoId, categoriaResolucao) {
    // Verificar se chamado existe e está em atendimento
    const chamado = await this.buscarPorId(id);
    if (!chamado) {
      throw new Error('Chamado não encontrado');
    }

    if (chamado.status !== 'em_atendimento') {
      throw new Error('Chamado não está em atendimento');
    }

    const query = `
      UPDATE chamados 
      SET status = 'finalizado',
          observacoes = $1,
          tempo_finalizacao = NOW(),
          updated_at = NOW()
      WHERE id = $2 AND status = 'em_atendimento'
    `;

    try {
      const result = await db.query(query, [categoriaResolucao, id]);
      if (result.rowCount === 0) {
        throw new Error('Não foi possível finalizar o chamado');
      }
      return await this.buscarPorId(id);
    } catch (error) {
      console.error('Erro ao finalizar chamado:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Adicionar observações
  static async adicionarObservacoes(id, observacoes) {
    const query = `
      UPDATE chamados 
      SET observacoes = COALESCE($1, observacoes),
          atualizado_em = NOW()
      WHERE id = $2
    `;

    try {
      const result = await db.query(query, [observacoes, id]);
      if (result.rowCount === 0) {
        throw new Error('Chamado não encontrado');
      }
      return await this.buscarPorId(id);
    } catch (error) {
      console.error('Erro ao adicionar observações:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Atualizar prioridade
  static async atualizarPrioridade(id, prioridade) {
    const query = 'UPDATE chamados SET prioridade = $1, updated_at = NOW() WHERE id = $2';

    try {
      const result = await db.query(query, [prioridade, id]);
      if (result.rowCount === 0) {
        throw new Error('Chamado não encontrado');
      }
      return await this.buscarPorId(id);
    } catch (error) {
      console.error('Erro ao atualizar prioridade:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Reabrir chamado
  static async reabrir(id, motivo) {
    const chamado = await this.buscarPorId(id);
    if (!chamado) {
      throw new Error('Chamado não encontrado');
    }

    if (chamado.status !== 'finalizado') {
      throw new Error('Apenas chamados finalizados podem ser reabertos');
    }

    const observacaoReabertura = `CHAMADO REABERTO: ${motivo}`;

    const query = `
      UPDATE chamados 
      SET status = 'aberto',
          tecnico_id = NULL,
          observacoes = CASE 
            WHEN observacoes IS NULL OR observacoes = '' THEN $1::text
            ELSE CONCAT(observacoes, '\n---\n', $1::text)
          END,
          tempo_atendimento = NULL,
          tempo_finalizacao = NULL,
          updated_at = NOW()
      WHERE id = $2
    `;

    try {
      await db.query(query, [observacaoReabertura, id]);
      return await this.buscarPorId(id);
    } catch (error) {
      console.error('Erro ao reabrir chamado:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Obter estatísticas gerais
  static async obterEstatisticas(filtros = {}) {
    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (filtros.data_inicio) {
      whereClause += ` AND DATE(criado_em) >= $${paramIndex}`;
      params.push(filtros.data_inicio);
      paramIndex++;
    }

    if (filtros.data_fim) {
      whereClause += ` AND DATE(criado_em) <= $${paramIndex}`;
      params.push(filtros.data_fim);
      paramIndex++;
    }

    if (filtros.tecnico_id) {
      whereClause += ` AND tecnico_id = $${paramIndex}`;
      params.push(filtros.tecnico_id);
      paramIndex++;
    }

    if (filtros.sala_id) {
      whereClause += ` AND sala_id = $${paramIndex}`;
      params.push(filtros.sala_id);
      paramIndex++;
    }

    const query = `
      SELECT 
        COUNT(*) as total_chamados,
        COUNT(CASE WHEN status = 'aberto' THEN 1 END) as chamados_abertos,
        COUNT(CASE WHEN status = 'em_atendimento' THEN 1 END) as chamados_em_atendimento,
        COUNT(CASE WHEN status = 'finalizado' THEN 1 END) as chamados_finalizados,
        COUNT(CASE WHEN prioridade = 'urgente' THEN 1 END) as chamados_urgentes,
        AVG(CASE 
          WHEN status = 'finalizado' AND finalizado_em IS NOT NULL AND assumido_em IS NOT NULL
          THEN EXTRACT(EPOCH FROM (finalizado_em - assumido_em))/60
        END) as tempo_medio_resolucao,
        AVG(CASE 
          WHEN assumido_em IS NOT NULL
          THEN EXTRACT(EPOCH FROM (assumido_em - criado_em))/60
        END) as tempo_medio_resposta
      FROM chamados 
      ${whereClause}
    `;

    try {
      const result = await db.query(query, params);
      return result.rows[0];
    } catch (error) {
      console.error('Erro ao obter estatísticas:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Obter chamados por status para Kanban
  static async obterPorStatus() {
    const query = `
      SELECT c.*, 
             s.numero as sala_numero, s.nome as sala_nome,
             u.nome as tecnico_nome
      FROM chamados c
      LEFT JOIN salas s ON c.sala_id = s.id
      LEFT JOIN usuarios u ON c.tecnico_id = u.id
      ORDER BY 
        CASE c.prioridade WHEN 'urgente' THEN 1 ELSE 2 END,
        c.criado_em ASC
    `;

    try {
      const result = await db.query(query);
      const chamados = result.rows.map(row => new Chamado(row));
      
      return {
        abertos: chamados.filter(c => c.status === 'aberto'),
        em_atendimento: chamados.filter(c => c.status === 'em_atendimento'),
        finalizados: chamados.filter(c => c.status === 'finalizado')
      };
    } catch (error) {
      console.error('Erro ao obter chamados por status:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Contar chamados
  static async contar(filtros = {}) {
    let query = 'SELECT COUNT(*) as total FROM chamados WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (filtros.status) {
      query += ` AND status = $${paramIndex}`;
      params.push(filtros.status);
      paramIndex++;
    }

    if (filtros.prioridade) {
      query += ` AND prioridade = $${paramIndex}`;
      params.push(filtros.prioridade);
      paramIndex++;
    }

    if (filtros.sala_id) {
      query += ` AND sala_id = $${paramIndex}`;
      params.push(filtros.sala_id);
      paramIndex++;
    }

    if (filtros.tecnico_id) {
      query += ` AND tecnico_id = $${paramIndex}`;
      params.push(filtros.tecnico_id);
      paramIndex++;
    }

    if (filtros.categoria) {
      query += ` AND categoria = $${paramIndex}`;
      params.push(filtros.categoria);
      paramIndex++;
    }

    if (filtros.data_inicio) {
      query += ` AND DATE(created_at) >= $${paramIndex}`;
      params.push(filtros.data_inicio);
      paramIndex++;
    }

    if (filtros.data_fim) {
      query += ` AND DATE(created_at) <= $${paramIndex}`;
      params.push(filtros.data_fim);
      paramIndex++;
    }

    if (filtros.busca) {
      query += ` AND (descricao ILIKE $${paramIndex} OR titulo ILIKE $${paramIndex + 1})`;
      params.push(`%${filtros.busca}%`, `%${filtros.busca}%`);
      paramIndex += 2;
    }

    try {
      const result = await db.query(query, params);
      return result.rows[0].total;
    } catch (error) {
      console.error('Erro ao contar chamados:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Calcular tempo decorrido
  calcularTempoDecorrido() {
    const agora = new Date();
    const inicio = new Date(this.criado_em);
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

  // Verificar se é urgente por tempo
  isUrgentePorTempo() {
    const agora = new Date();
    const inicio = new Date(this.criado_em);
    const diferencaMs = agora - inicio;
    const minutos = Math.floor(diferencaMs / (1000 * 60));
    
    // Considerar urgente se passou de 30 minutos sem atendimento
    return this.status === 'aberto' && minutos > 30;
  }

  // Adicionar observação
  static async adicionarObservacao(id, usuarioId, observacao) {
    const chamado = await this.buscarPorId(id);
    if (!chamado) {
      throw new Error('Chamado não encontrado');
    }

    const novaObservacao = `[${new Date().toLocaleString('pt-BR')}] ${observacao}`;

    const query = `
      UPDATE chamados 
      SET observacoes = CASE 
            WHEN observacoes IS NULL OR observacoes = '' THEN $1::text
            ELSE CONCAT(observacoes, '\n---\n', $1::text)
          END,
          updated_at = NOW()
      WHERE id = $2
    `;

    try {
      await db.query(query, [novaObservacao, id]);
      return await this.buscarPorId(id);
    } catch (error) {
      console.error('Erro ao adicionar observação:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Serializar para JSON
  toJSON() {
    return {
      id: this.id,
      numero: this.numero,
      sala_id: this.sala_id,
      usuario_id: this.usuario_id,
      tecnico_id: this.tecnico_id,
      titulo: this.titulo,
      categoria: this.categoria,
      status: this.status,
      prioridade: this.prioridade,
      descricao: this.descricao,
      solicitante: this.solicitante,
      observacoes: this.observacoes,
      tempo_abertura: this.tempo_abertura,
      tempo_atendimento: this.tempo_atendimento,
      tempo_finalizacao: this.tempo_finalizacao,
      tempo_resposta_minutos: this.tempo_resposta_minutos,
      ativo: this.ativo,
      created_at: this.created_at,
      updated_at: this.updated_at,
      
      // Objeto sala estruturado para o frontend
      sala: this.sala_numero && this.sala_nome ? {
        numero: this.sala_numero,
        nome: this.sala_nome
      } : null,
      
      // Campos de JOIN (mantidos para compatibilidade)
      sala_numero: this.sala_numero,
      sala_nome: this.sala_nome,
      tecnico_nome: this.tecnico_nome,
      
      // Campos legados para compatibilidade
      professor_nome: this.professor_nome,
      professor_email: this.professor_email,
      criado_em: this.criado_em,
      assumido_em: this.assumido_em,
      finalizado_em: this.finalizado_em,
      atualizado_em: this.atualizado_em,
      solucao: this.solucao,
      tempo_estimado: this.tempo_estimado,
      
      // Campos calculados
      tempo_decorrido: this.calcularTempoDecorrido(),
      urgente_por_tempo: this.isUrgentePorTempo()
    };
  }
}

module.exports = Chamado;
