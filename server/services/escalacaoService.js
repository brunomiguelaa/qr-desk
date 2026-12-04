const db = require('../config/database');

class EscalacaoService {
  constructor() {
    this.isRunning = false;
    this.intervalId = null;
  }

  // Iniciar o serviço de escalação automática
  iniciar() {
    if (this.isRunning) {
      console.log('⚠️ Serviço de escalação já está em execução');
      return;
    }

    console.log('🚀 Iniciando serviço de escalação automática...');
    
    // Executa a cada 10 segundos
    this.intervalId = setInterval(async () => {
      await this.executarEscalacao();
    }, 10000); // 10 segundos

    this.isRunning = true;
    console.log('✅ Serviço de escalação iniciado - verificando a cada 10 segundos');
  }

  // Parar o serviço
  parar() {
    if (!this.isRunning) {
      console.log('⚠️ Serviço de escalação não está em execução');
      return;
    }

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = false;
    console.log('🛑 Serviço de escalação parado');
  }

  // Executar a lógica de escalação
  async executarEscalacao() {
    try {
      console.log('🔍 Verificando chamados para escalação automática...');
      
      // Buscar chamados abertos que não são urgentes e estão há mais de 30 minutos
      const query = `
        SELECT id, numero, descricao, prioridade, tempo_abertura, 
               EXTRACT(EPOCH FROM (NOW() - tempo_abertura))/60 as minutos_aberto
        FROM chamados 
        WHERE status = 'aberto' 
          AND prioridade != 'urgente' 
          AND tempo_abertura < NOW() - INTERVAL '30 minutes'
      `;

      const result = await db.query(query);
      
      if (result.rows.length === 0) {
        console.log('✅ Nenhum chamado precisa de escalação no momento');
        return;
      }

      console.log(`📋 Encontrados ${result.rows.length} chamado(s) para escalação:`);
      
      for (const chamado of result.rows) {
        console.log(`  - Chamado #${chamado.numero}: ${Math.floor(chamado.minutos_aberto)} minutos aberto`);
        
        // Atualizar prioridade para urgente
        await this.escalarChamado(chamado.id, chamado.numero);
      }

    } catch (error) {
      console.error('❌ Erro na escalação automática:', error);
    }
  }

  // Escalar um chamado específico para urgente
  async escalarChamado(chamadoId, numero) {
    try {
      const updateQuery = `
        UPDATE chamados 
        SET prioridade = 'urgente', 
            updated_at = NOW() 
        WHERE id = $1
      `;
      
      await db.query(updateQuery, [chamadoId]);
      
      console.log(`🚨 Chamado #${numero} escalado para URGENTE automaticamente`);
      
      // Emitir notificação via Socket.IO se disponível
      if (global.socketEmit) {
        // Buscar dados completos do chamado para notificação
        const chamadoQuery = `
          SELECT c.*, s.numero as sala_numero, s.nome as sala_nome,
                 u.nome as professor_nome, u.email as professor_email
          FROM chamados c
          LEFT JOIN salas s ON c.sala_id = s.id
          LEFT JOIN usuarios u ON c.usuario_id = u.id
          WHERE c.id = $1
        `;
        
        const chamadoResult = await db.query(chamadoQuery, [chamadoId]);
        
        if (chamadoResult.rows.length > 0) {
          const chamadoData = chamadoResult.rows[0];
          
          // Notificar sobre escalação automática
          global.socketEmit.toAll('chamadoEscalado', {
            id: chamadoData.id,
            numero: chamadoData.numero,
            descricao: chamadoData.descricao,
            sala: `${chamadoData.sala_numero} - ${chamadoData.sala_nome}`,
            professor: chamadoData.professor_nome,
            motivo: 'Escalação automática - mais de 30 minutos sem atendimento',
            timestamp: new Date()
          });
          
          // Notificar especificamente admins
          global.socketEmit.toAdmins('chamadoUrgente', {
            id: chamadoData.id,
            numero: chamadoData.numero,
            descricao: chamadoData.descricao,
            sala: `${chamadoData.sala_numero} - ${chamadoData.sala_nome}`,
            professor: chamadoData.professor_nome,
            escalacao_automatica: true,
            timestamp: new Date()
          });
        }
      }
      
    } catch (error) {
      console.error(`❌ Erro ao escalar chamado #${numero}:`, error);
    }
  }

  // Obter status do serviço
  getStatus() {
    return {
      rodando: this.isRunning,
      proximaExecucao: this.job ? this.job.nextDates().toString() : null
    };
  }

  // Executar escalação manual (para testes)
  async executarManual() {
    console.log('🔧 Executando escalação manual...');
    await this.executarEscalacao();
  }
}

// Exportar instância singleton
const escalacaoService = new EscalacaoService();

module.exports = escalacaoService;