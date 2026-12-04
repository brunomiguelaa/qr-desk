import React from 'react';
import { 
  formatarNomeTecnico, 
  formatarTempoAberto, 
  verificarSeUrgente 
} from '../services/firestoreService';

const ChamadoCard = ({ 
  chamado, 
  onAssumirChamado, 
  onFinalizarChamado, 
  onOpenModal, 
  currentUser,
  readonly = false 
}) => {
  const isUrgente = verificarSeUrgente(chamado);

  const getStatusColor = (status) => {
    switch (status) {
      case 'aberto':
        return isUrgente 
          ? 'border-red-500/60 bg-slate-900 shadow-red-950/40 hover:border-red-400' 
          : 'border-red-500/30 bg-slate-900/95 hover:border-red-400/60';
      case 'em_atendimento':
        return isUrgente
          ? 'border-amber-500/70 bg-slate-900 shadow-amber-950/40 hover:border-amber-400'
          : 'border-amber-500/30 bg-slate-900/95 hover:border-amber-400/60';
      case 'finalizado':
        return 'border-emerald-500/30 bg-slate-900/95 hover:border-emerald-400/60';
      default:
        return 'border-slate-700 bg-slate-900 hover:border-slate-600';
    }
  };

  const podeAssumirChamado = () => {
    return chamado.status === 'aberto' && !readonly;
  };

  const podeFinalizarChamado = () => {
    if (readonly) return false;
    if (chamado.status !== 'em_atendimento') return false;
    
    if (currentUser?.tipo === 'admin_geral') return true;
    
    if (currentUser?.tipo === 'tecnico_apoio') {
      return chamado.tecnico_id === currentUser?.id || chamado.tecnico_id === currentUser?.uid;
    }
    
    return true;
  };

  // Normalização de dados para o Card
  const salaNumero = chamado.sala_numero ? (chamado.sala_numero.toLowerCase().startsWith('sala') ? chamado.sala_numero : `Sala ${chamado.sala_numero}`) : (chamado.sala?.numero ? `Sala ${chamado.sala.numero}` : '');
  const salaNome = chamado.sala_nome || chamado.sala?.nome || '';
  const solicitante = chamado.solicitante || chamado.professor_nome || 'Não informado';
  const nomeTecnico = formatarNomeTecnico(chamado.tecnico_nome, chamado.tecnico_email);

  return (
    <div 
      className={`
        transition-all duration-200 shadow-md hover:shadow-xl border-2 rounded-2xl p-3.5 sm:p-4 cursor-pointer relative min-w-0 overflow-hidden w-full
        ${isUrgente ? 'ring-2 ring-red-500/70' : ''}
        ${getStatusColor(chamado.status)}
      `}
      onClick={() => onOpenModal(chamado)}
    >
      {/* 1. LINHA DE CIMA: Prioridade (Normal ou Urgente) e Tempo Aberto ao Lado */}
      <div className="flex items-center justify-between gap-2 mb-2.5 min-w-0">
        <span 
          className={`
            inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider whitespace-nowrap
            ${isUrgente 
              ? 'bg-red-500/20 text-red-300 border border-red-500/50 animate-pulse' 
              : 'bg-slate-800 text-slate-300 border border-slate-700/80'
            }
          `}
        >
          {isUrgente ? '🚨 Urgente' : '📋 Normal'}
        </span>

        <span className="text-xs font-semibold text-slate-400 whitespace-nowrap flex items-center gap-1">
          <span>⏱️</span>
          <span>{formatarTempoAberto(chamado.tempo_abertura || chamado.created_at)}</span>
        </span>
      </div>

      {/* 2. SEGUNDA LINHA: Número da sala e identificação numa linha só dedicada */}
      <div className="mb-2 flex items-center flex-wrap gap-1.5 min-w-0">
        {salaNumero && (
          <span className="text-sm font-black text-indigo-400">
            {salaNumero}
          </span>
        )}
        {salaNumero && salaNome && salaNome.trim().toLowerCase() !== salaNumero.trim().toLowerCase() && (
          <span className="text-slate-500 text-xs font-bold">—</span>
        )}
        {salaNome && (!salaNumero || salaNome.trim().toLowerCase() !== salaNumero.trim().toLowerCase()) && (
          <span className="text-sm font-bold text-white truncate">
            {salaNome}
          </span>
        )}
        {!salaNumero && !salaNome && (
          <span className="text-sm font-semibold text-slate-400 italic">
            Local não informado
          </span>
        )}
      </div>

      {/* 3. Solicitante */}
      <div className="mb-2 flex items-center text-xs text-indigo-300 bg-indigo-950/60 border border-indigo-800/40 px-2.5 py-1.5 rounded-xl font-medium min-w-0">
        <span className="mr-1.5 text-sm flex-shrink-0">👤</span>
        <span className="truncate">
          <strong className="font-bold text-indigo-200">Solicitante:</strong> {solicitante}
        </span>
      </div>

      {/* 4. Título do Chamado */}
      {chamado.titulo && (
        <div className="mb-1">
          <h4 className="text-sm font-black text-white leading-snug break-words">
            {chamado.titulo}
          </h4>
        </div>
      )}

      {/* 5. Descrição */}
      {chamado.descricao && (
        <div className="mb-2">
          <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed break-words">
            {chamado.descricao}
          </p>
        </div>
      )}

      {/* 6. Técnico Responsável Formatado */}
      {nomeTecnico && (
        <div className="mb-2.5 flex items-center text-xs text-emerald-300 bg-emerald-950/60 border border-emerald-800/50 px-2.5 py-1.5 rounded-xl font-medium min-w-0">
          <span className="mr-1.5 text-sm flex-shrink-0">🛠️</span>
          <span className="truncate">
            <strong className="text-emerald-200 font-bold">Assumido por:</strong> {nomeTecnico}
          </span>
        </div>
      )}

      {/* 7. Observações / Resolução (se finalizado) */}
      {chamado.status === 'finalizado' && (chamado.solucao || (typeof chamado.observacoes === 'string' && chamado.observacoes)) && (
        <div className="mb-2.5 text-xs text-emerald-300 bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-800/40 break-words">
          <span className="font-bold text-white">Resolução: </span>
          {chamado.solucao || chamado.observacoes}
        </div>
      )}

      {/* 8. Botões de Ação */}
      {!readonly && (
        <div className="flex space-x-2 pt-2 border-t border-slate-800/80" onClick={(e) => e.stopPropagation()}>
          {podeAssumirChamado() && (
            <button
              onClick={() => onAssumirChamado(chamado.id)}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 px-3 rounded-xl shadow-md shadow-indigo-500/20 transition-all"
            >
              Assumir Chamado
            </button>
          )}
          
          {podeFinalizarChamado() && (
            <button
              onClick={() => onOpenModal(chamado)}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-3 rounded-xl shadow-md shadow-emerald-500/20 transition-all"
            >
              Finalizar
            </button>
          )}
        </div>
      )}

      {/* Indicador luminoso de urgência */}
      {isUrgente && (
        <div className="absolute top-2.5 right-2.5 pointer-events-none">
          <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></div>
        </div>
      )}
    </div>
  );
};

export default ChamadoCard;