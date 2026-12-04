const db = require('../config/database');

class Sala {
  constructor(data) {
    this.id = data.id;
    this.numero = data.numero;
    this.nome = data.nome;
    this.descricao = data.descricao;
    this.andar = data.andar;
    this.bloco = data.bloco;
    this.capacidade = data.capacidade;
    this.equipamentos = data.equipamentos;
    this.ativo = data.ativo !== undefined ? data.ativo : true;
    this.qr_code = data.qr_code;
    this.criado_em = data.criado_em;
    this.atualizado_em = data.atualizado_em;
  }

  // Criar nova sala
  static async criar(dadosSala) {
    const { 
      numero, 
      nome, 
      descricao, 
      andar = '1', 
      bloco = 'A', 
      capacidade, 
      equipamentos,
      ativo = true 
    } = dadosSala;
    
    // Verificar se número da sala já existe
    const salaExistente = await this.buscarPorNumero(numero);
    if (salaExistente) {
      throw new Error('Número da sala já está em uso');
    }

    // Gerar código QR único
    const qrCode = this.gerarCodigoQR();

    const query = `
      INSERT INTO salas (numero, nome, descricao, andar, bloco, capacidade, equipamentos, ativo, qr_code, criado_em, atualizado_em)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
      RETURNING *
    `;

    try {
      const result = await db.query(query, [
        numero, nome, descricao, andar, bloco, capacidade, 
        JSON.stringify(equipamentos || []), ativo, qrCode
      ]);
      return new Sala(result.rows[0]);
    } catch (error) {
      console.error('Erro ao criar sala:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Buscar sala por ID
  static async buscarPorId(id) {
    const query = 'SELECT * FROM salas WHERE id = $1 AND ativo = true';
    
    try {
      const result = await db.query(query, [id]);
      if (result.rows.length > 0) {
        const sala = new Sala(result.rows[0]);
        // Parse do JSON de equipamentos
        if (sala.equipamentos) {
          try {
            // Se já é um objeto, não precisa fazer parse
            if (typeof sala.equipamentos === 'string') {
              sala.equipamentos = JSON.parse(sala.equipamentos);
            }
          } catch (parseError) {
            console.warn('Erro ao fazer parse dos equipamentos:', parseError);
            sala.equipamentos = [];
          }
        }
        return sala;
      }
      return null;
    } catch (error) {
      console.error('Erro ao buscar sala por ID:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Buscar sala por número
  static async buscarPorNumero(numero) {
    const query = 'SELECT * FROM salas WHERE numero = $1 AND ativo = true';
    
    try {
      const result = await db.query(query, [numero]);
      if (result.rows.length > 0) {
        const sala = new Sala(result.rows[0]);
        if (sala.equipamentos) {
          try {
            // Se já é um objeto, não precisa fazer parse
            if (typeof sala.equipamentos === 'string') {
              sala.equipamentos = JSON.parse(sala.equipamentos);
            }
          } catch (parseError) {
            console.warn('Erro ao fazer parse dos equipamentos:', parseError);
            sala.equipamentos = [];
          }
        }
        return sala;
      }
      return null;
    } catch (error) {
      console.error('Erro ao buscar sala por número:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Buscar sala por QR Code
  static async buscarPorQRCode(qrCode) {
    const query = 'SELECT * FROM salas WHERE qr_code = $1 AND ativo = true';
    
    try {
      const result = await db.query(query, [qrCode]);
      if (result.rows.length > 0) {
        const sala = new Sala(result.rows[0]);
        if (sala.equipamentos) {
          try {
            // Se já é um objeto, não precisa fazer parse
            if (typeof sala.equipamentos === 'string') {
              sala.equipamentos = JSON.parse(sala.equipamentos);
            }
          } catch (parseError) {
            console.warn('Erro ao fazer parse dos equipamentos:', parseError);
            sala.equipamentos = [];
          }
        }
        return sala;
      }
      return null;
    } catch (error) {
      console.error('Erro ao buscar sala por QR Code:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Listar todas as salas
  static async listar(filtros = {}) {
    let query = 'SELECT * FROM salas WHERE ativo = true';
    const params = [];
    let paramIndex = 1;

    // Aplicar filtros
    if (filtros.andar) {
      query += ` AND andar = $${paramIndex}`;
      params.push(filtros.andar);
      paramIndex++;
    }

    if (filtros.bloco) {
      query += ` AND bloco = $${paramIndex}`;
      params.push(filtros.bloco);
      paramIndex++;
    }

    if (filtros.busca) {
      query += ` AND (numero ILIKE $${paramIndex} OR nome ILIKE $${paramIndex + 1} OR descricao ILIKE $${paramIndex + 2})`;
      params.push(`%${filtros.busca}%`, `%${filtros.busca}%`, `%${filtros.busca}%`);
      paramIndex += 3;
    }

    // Ordenação
    const ordenacao = filtros.ordenacao || 'numero';
    const direcao = filtros.direcao || 'ASC';
    query += ` ORDER BY ${ordenacao} ${direcao}`;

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
      return result.rows.map(row => {
        const sala = new Sala(row);
        if (sala.equipamentos) {
          try {
            // Se já é um objeto, não precisa fazer parse
            if (typeof sala.equipamentos === 'string') {
              sala.equipamentos = JSON.parse(sala.equipamentos);
            }
          } catch (parseError) {
            console.warn('Erro ao fazer parse dos equipamentos:', parseError);
            sala.equipamentos = [];
          }
        }
        return sala;
      });
    } catch (error) {
      console.error('Erro ao listar salas:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Atualizar sala
  static async atualizar(id, dadosAtualizacao) {
    const { numero, nome, descricao, andar, bloco, capacidade, equipamentos } = dadosAtualizacao;
    
    // Verificar se a sala existe
    const salaExistente = await this.buscarPorId(id);
    if (!salaExistente) {
      throw new Error('Sala não encontrada');
    }

    // Se o número foi alterado, verificar se não está em uso
    if (numero && numero !== salaExistente.numero) {
      const salaComNumero = await this.buscarPorNumero(numero);
      if (salaComNumero) {
        throw new Error('Número da sala já está em uso');
      }
    }

    const query = `
      UPDATE salas 
      SET numero = $1, nome = $2, descricao = $3, andar = $4, bloco = $5, 
          capacidade = $6, equipamentos = $7, atualizado_em = NOW()
      WHERE id = $8
    `;

    try {
      const result = await db.query(query, [
        numero || salaExistente.numero,
        nome || salaExistente.nome,
        descricao || salaExistente.descricao,
        andar || salaExistente.andar,
        bloco || salaExistente.bloco,
        capacidade || salaExistente.capacidade,
        JSON.stringify(equipamentos || salaExistente.equipamentos),
        id
      ]);

      if (result.rowCount === 0) {
        throw new Error('Sala não encontrada');
      }

      return await this.buscarPorId(id);
    } catch (error) {
      console.error('Erro ao atualizar sala:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Desativar sala
  static async desativar(id) {
    const query = 'UPDATE salas SET ativo = false WHERE id = $1';

    try {
      const result = await db.query(query, [id]);
      if (result.rowCount === 0) {
        throw new Error('Sala não encontrada');
      }
      return true;
    } catch (error) {
      console.error('Erro ao desativar sala:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Regenerar QR Code
  static async regenerarQRCode(id) {
    const novoQRCode = this.gerarCodigoQR();
    const query = 'UPDATE salas SET qr_code = $1, atualizado_em = NOW() WHERE id = $2';

    try {
      const result = await db.query(query, [novoQRCode, id]);
      if (result.rowCount === 0) {
        throw new Error('Sala não encontrada');
      }
      return await this.buscarPorId(id);
    } catch (error) {
      console.error('Erro ao regenerar QR Code:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Gerar código QR único
  static gerarCodigoQR() {
    return 'QR_' + Math.random().toString(36).substr(2, 9).toUpperCase() + 
           '_' + Date.now().toString(36).toUpperCase();
  }

  // Obter estatísticas da sala
  static async obterEstatisticas(id) {
    const query = `
      SELECT 
        COUNT(*) as total_chamados,
        COUNT(CASE WHEN status = 'aberto' THEN 1 END) as chamados_abertos,
        COUNT(CASE WHEN status = 'em_atendimento' THEN 1 END) as chamados_em_atendimento,
        COUNT(CASE WHEN status = 'finalizado' THEN 1 END) as chamados_finalizados,
        AVG(CASE 
          WHEN status = 'finalizado' AND finalizado_em IS NOT NULL AND assumido_em IS NOT NULL
          THEN EXTRACT(EPOCH FROM (finalizado_em - assumido_em))/60
        END) as tempo_medio_resolucao
      FROM chamados 
      WHERE sala_id = $1
    `;

    try {
      const result = await db.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Erro ao obter estatísticas da sala:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Obter chamados recentes da sala
  static async obterChamadosRecentes(id, limite = 10) {
    const query = `
      SELECT c.*, u.nome as tecnico_nome
      FROM chamados c
      LEFT JOIN usuarios u ON c.tecnico_id = u.id
      WHERE c.sala_id = $1
      ORDER BY c.criado_em DESC
      LIMIT $2
    `;

    try {
      const result = await db.query(query, [id, limite]);
      return result.rows;
    } catch (error) {
      console.error('Erro ao obter chamados recentes da sala:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Contar salas
  static async contar(filtros = {}) {
    let query = 'SELECT COUNT(*) as total FROM salas WHERE ativo = true';
    const params = [];
    let paramIndex = 1;

    if (filtros.andar) {
      query += ` AND andar = $${paramIndex}`;
      params.push(filtros.andar);
      paramIndex++;
    }

    if (filtros.bloco) {
      query += ` AND bloco = $${paramIndex}`;
      params.push(filtros.bloco);
      paramIndex++;
    }

    if (filtros.busca) {
      query += ` AND (numero ILIKE $${paramIndex} OR nome ILIKE $${paramIndex + 1} OR descricao ILIKE $${paramIndex + 2})`;
      params.push(`%${filtros.busca}%`, `%${filtros.busca}%`, `%${filtros.busca}%`);
      paramIndex += 3;
    }

    try {
      const result = await db.query(query, params);
      return result.rows[0].total;
    } catch (error) {
      console.error('Erro ao contar salas:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Listar andares únicos
  static async listarAndares() {
    const query = 'SELECT DISTINCT andar FROM salas WHERE ativo = true ORDER BY andar';

    try {
      const result = await db.query(query);
      return result.rows.map(row => row.andar);
    } catch (error) {
      console.error('Erro ao listar andares:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Listar blocos únicos
  static async listarBlocos() {
    const query = 'SELECT DISTINCT bloco FROM salas WHERE ativo = true ORDER BY bloco';

    try {
      const result = await db.query(query);
      return result.rows.map(row => row.bloco);
    } catch (error) {
      console.error('Erro ao listar blocos:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Serializar para JSON
  toJSON() {
    return {
      id: this.id,
      numero: this.numero,
      nome: this.nome,
      descricao: this.descricao,
      andar: this.andar,
      bloco: this.bloco,
      capacidade: this.capacidade,
      equipamentos: this.equipamentos,
      ativo: this.ativo,
      qr_code: this.qr_code,
      criado_em: this.criado_em,
      atualizado_em: this.atualizado_em
    };
  }
}

module.exports = Sala;