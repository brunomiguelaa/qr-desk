const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

class Usuario {
  constructor(data) {
    this.id = data.id;
    this.nome = data.nome;
    this.email = data.email;
    this.senha_hash = data.senha_hash;
    this.tipo = data.tipo; // 'admin_geral', 'tecnico_apoio'
    this.ativo = data.ativo !== undefined ? data.ativo : true;
    this.criado_em = data.created_at;
    this.atualizado_em = data.updated_at;
  }

  // Criar novo usuário
  static async criar(dadosUsuario) {
    console.log('🔍 DEBUG - Dados recebidos no método criar:', dadosUsuario);
    const { nome, email, senha, tipo } = dadosUsuario;
    console.log('🔍 DEBUG - Dados extraídos:', { nome, email, senha: senha ? '***' : undefined, tipo });
    
    // Verificar se email já existe
    const usuarioExistente = await this.buscarPorEmail(email);
    if (usuarioExistente) {
      throw new Error('Email já está em uso');
    }

    // Hash da senha
    const senhaHash = await bcrypt.hash(senha, 12);
    console.log('🔍 DEBUG - Hash gerado:', senhaHash ? senhaHash.substring(0, 20) + '...' : 'NULL');

    const query = `
      INSERT INTO usuarios (nome, email, senha_hash, tipo, ativo, created_at, updated_at)
      VALUES ($1, $2, $3, $4, true, NOW(), NOW())
      RETURNING id
    `;
    
    const params = [nome, email, senhaHash, tipo];
    console.log('🔍 DEBUG - Query:', query);
    console.log('🔍 DEBUG - Parâmetros:', params.map((p, i) => i === 2 ? (p ? p.substring(0, 20) + '...' : 'NULL') : p));

    try {
      const result = await db.query(query, params);
      console.log('🔍 DEBUG - Resultado da inserção:', result.rows[0]);
      return await this.buscarPorId(result.rows[0].id);
    } catch (error) {
      console.error('❌ DEBUG - Erro detalhado ao criar usuário:', {
        message: error.message,
        code: error.code,
        position: error.position,
        detail: error.detail,
        hint: error.hint
      });
      
      // Verificar se é erro de email duplicado
      if (error.code === '23505' && error.detail && error.detail.includes('email')) {
        throw new Error('Este email já está sendo usado por outro usuário');
      }
      
      throw new Error('Erro interno do servidor');
    }
  }

  // Buscar usuário por ID
  static async buscarPorId(id) {
    const query = 'SELECT * FROM usuarios WHERE id = $1 AND ativo = true';
    
    try {
      const result = await db.query(query, [id]);
      return result.rows.length > 0 ? new Usuario(result.rows[0]) : null;
    } catch (error) {
      console.error('Erro ao buscar usuário por ID:', error.message);
      throw new Error('Erro interno do servidor');
    }
  }

  // Buscar usuário por email
  static async buscarPorEmail(email) {
    const query = 'SELECT * FROM usuarios WHERE email = $1 AND ativo = true';
    
    try {
      const result = await db.query(query, [email]);
      return result.rows.length > 0 ? new Usuario(result.rows[0]) : null;
    } catch (error) {
      console.error('Erro ao buscar usuário por email:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Listar todos os usuários
  static async listar(filtros = {}) {
    let query = 'SELECT * FROM usuarios WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    // Aplicar filtro de ativo (padrão: apenas ativos)
    if (filtros.hasOwnProperty('ativo')) {
      query += ` AND ativo = $${paramIndex}`;
      params.push(filtros.ativo);
      paramIndex++;
    } else {
      // Se não especificado, mostrar apenas ativos (comportamento padrão)
      query += ` AND ativo = true`;
    }

    // Aplicar filtros
    if (filtros.tipo) {
      query += ` AND tipo = $${paramIndex}`;
      params.push(filtros.tipo);
      paramIndex++;
    }

    if (filtros.busca) {
      query += ` AND (nome ILIKE $${paramIndex} OR email ILIKE $${paramIndex + 1})`;
      params.push(`%${filtros.busca}%`, `%${filtros.busca}%`);
      paramIndex += 2;
    }

    // Ordenação
    query += ' ORDER BY nome ASC';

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
      return result.rows.map(row => new Usuario(row));
    } catch (error) {
      console.error('Erro ao listar usuários:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Atualizar usuário
  static async atualizar(id, dadosAtualizacao) {
    const { nome, email, tipo, ativo } = dadosAtualizacao;
    
    // Verificar se usuário existe
    const usuarioExistente = await this.buscarPorId(id);
    if (!usuarioExistente) {
      throw new Error('Usuário não encontrado');
    }

    // Verificar se email já está em uso por outro usuário
    if (email && email !== usuarioExistente.email) {
      const emailEmUso = await this.buscarPorEmail(email);
      if (emailEmUso && emailEmUso.id !== id) {
        throw new Error('Email já está em uso');
      }
    }

    const query = `
      UPDATE usuarios 
      SET nome = COALESCE($1, nome),
          email = COALESCE($2, email),
          tipo = COALESCE($3, tipo),
          ativo = COALESCE($4, ativo),
          updated_at = NOW()
      WHERE id = $5
    `;

    try {
      await db.query(query, [nome, email, tipo, ativo, id]);
      return await this.buscarPorId(id);
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Atualizar senha
  static async atualizarSenha(id, senhaAtual, novaSenha) {
    const usuario = await this.buscarPorId(id);
    if (!usuario) {
      throw new Error('Usuário não encontrado');
    }

    // Verificar senha atual
    const senhaValida = await bcrypt.compare(senhaAtual, usuario.senha);
    if (!senhaValida) {
      throw new Error('Senha atual incorreta');
    }

    // Hash da nova senha
    const novaSenhaHash = await bcrypt.hash(novaSenha, 12);

    const query = 'UPDATE usuarios SET senha_hash = $1, updated_at = NOW() WHERE id = $2';

    try {
      await db.query(query, [novaSenhaHash, id]);
      return true;
    } catch (error) {
      console.error('Erro ao atualizar senha:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Alterar senha (sem verificar senha atual - para reset)
  static async alterarSenha(id, novaSenha) {
    const usuario = await this.buscarPorId(id);
    if (!usuario) {
      throw new Error('Usuário não encontrado');
    }

    // Hash da nova senha
    const novaSenhaHash = await bcrypt.hash(novaSenha, 12);

    const query = 'UPDATE usuarios SET senha_hash = $1, updated_at = NOW() WHERE id = $2';

    try {
      await db.query(query, [novaSenhaHash, id]);
      return true;
    } catch (error) {
      console.error('Erro ao alterar senha:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Desativar usuário (soft delete)
  static async desativar(id) {
    const query = 'UPDATE usuarios SET ativo = false, updated_at = NOW() WHERE id = $1';
    
    try {
      const result = await db.query(query, [id]);
      return result.rowCount > 0;
    } catch (error) {
      console.error('Erro ao desativar usuário:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Validar credenciais de login
  static async validarCredenciais(email, senha) {
    try {
      const usuario = await this.buscarPorEmail(email);
      if (!usuario) {
        return false;
      }

      const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);
      return senhaValida;
    } catch (error) {
      console.error('Erro ao validar credenciais:', error);
      return false;
    }
  }

  // Gerar token JWT
  gerarToken() {
    const payload = {
      id: this.id,
      email: this.email,
      tipo: this.tipo
    };

    return jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '24h'
    });
  }

  // Gerar refresh token
  gerarRefreshToken() {
    const payload = {
      id: this.id,
      tipo: 'refresh'
    };

    return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
    });
  }

  // Verificar permissões
  temPermissao(permissaoRequerida) {
    const permissoes = {
      admin_geral: ['admin_geral', 'tecnico_apoio'],
      tecnico_apoio: ['tecnico_apoio']
    };

    return permissoes[this.tipo]?.includes(permissaoRequerida) || false;
  }

  // Serializar para JSON (remover senha)
  toJSON() {
    const { senha_hash, ...usuarioSemSenha } = this;
    return usuarioSemSenha;
  }

  // Estatísticas do usuário
  static async obterEstatisticas(id) {
    const query = `
      SELECT 
        COUNT(*) as total_chamados,
        COUNT(CASE WHEN status = 'finalizado' THEN 1 END) as chamados_finalizados,
        AVG(CASE 
          WHEN status = 'finalizado' AND finalizado_em IS NOT NULL 
          THEN EXTRACT(EPOCH FROM (finalizado_em - criado_em))/60 
        END) as tempo_medio_resolucao
      FROM chamados 
      WHERE tecnico_id = $1
    `;

    try {
      const result = await db.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Erro ao obter estatísticas do usuário:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Atualizar último login do usuário
  static async atualizarUltimoLogin(id) {
    try {
      const query = 'UPDATE usuarios SET updated_at = CURRENT_TIMESTAMP WHERE id = $1';
      await db.query(query, [id]);
    } catch (error) {
      console.error('Erro ao atualizar último login:', error);
      throw new Error('Erro interno do servidor');
    }
  }

  // Contar total de usuários
  static async contar(filtros = {}) {
    let query = 'SELECT COUNT(*) as total FROM usuarios WHERE ativo = true';
    const params = [];
    let paramIndex = 1;

    if (filtros.tipo) {
      query += ` AND tipo = $${paramIndex}`;
      params.push(filtros.tipo);
      paramIndex++;
    }

    if (filtros.busca) {
      query += ` AND (nome ILIKE $${paramIndex} OR email ILIKE $${paramIndex + 1})`;
      params.push(`%${filtros.busca}%`, `%${filtros.busca}%`);
    }

    try {
      const result = await db.query(query, params);
      return result.rows[0].total;
    } catch (error) {
      console.error('Erro ao contar usuários:', error);
      throw new Error('Erro interno do servidor');
    }
  }
}

module.exports = Usuario;