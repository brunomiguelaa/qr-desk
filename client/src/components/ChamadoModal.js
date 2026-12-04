import React, { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  formatarIdentificacaoSala, 
  formatarNomeTecnico, 
  verificarSeUrgente 
} from '../services/firestoreService';

const ChamadoModal = ({ 
  chamado, 
  onClose, 
  onAssumirChamado, 
  onFinalizarChamado, 
  currentUser 
}) => {
  const [categoriaResolucao, setCategoriaResolucao] = useState('');
  const [observacaoPersonalizada, setObservacaoPersonalizada] = useState('');
  const [loading, setLoading] = useState(false);

  // Categorias de resolução padronizadas
  const categoriasResolucao = [
    'Projetor não liga',
    'Cabo HDMI',
    'Problema com notebook',
    'Orientação ao Usuário',
    'Saída de Som',
    'Equipamento de Empréstimo',
    'Credenciais de Colaborador',
    'Credenciais de Usuário',
    'Outros'
  ];

  const formatDateTime = (dateTime) => {
    try {
      if (!dateTime) return 'Data não registrada';
      return format(new Date(dateTime), 'dd/MM/yyyy HH:mm', { locale: ptBR });
    } catch (error) {
      return 'Data recente';
    }
  };

  const calcularTempoTotal = () => {
    if (chamado.tempo_resposta_minutos) {
      const horas = Math.floor(chamado.tempo_resposta_minutos / 60);
      const minutos = chamado.tempo_resposta_minutos % 60;
      
      if (horas > 0) {
        return `${horas}h ${minutos}min`;
      }
      return `${minutos}min`;
    }
    
    const agora = new Date();
    const abertura = new Date(chamado.tempo_abertura || chamado.created_at || agora);
    const diffMinutos = Math.max(0, Math.floor((agora - abertura) / (1000 * 60)));
    
    const horas = Math.floor(diffMinutos / 60);
    const minutos = diffMinutos % 60;
    
    if (horas > 0) {
      return `${horas}h ${minutos}min`;
    }
    return `${minutos}min`;
  };

  const handleAssumirChamado = async () => {
    setLoading(true);
    try {
      await onAssumirChamado(chamado.id);
      onClose();
    } catch (error) {
      console.error('Erro ao assumir chamado:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFinalizarChamado = async () => {
    if (!categoriaResolucao) {
      alert('Por favor, selecione uma categoria de resolução antes de finalizar o chamado.');
      return;
    }

    if (categoriaResolucao === 'Outros' && !observacaoPersonalizada.trim()) {
      alert('Por favor, descreva a resolução para a categoria "Outros".');
      return;
    }

    setLoading(true);
    try {
      const resolucao = categoriaResolucao === 'Outros' ? observacaoPersonalizada : categoriaResolucao;
      await onFinalizarChamado(chamado.id, categoriaResolucao, resolucao);
      onClose();
    } catch (error) {
      console.error('Erro ao finalizar chamado:', error);
    } finally {
      setLoading(false);
    }
  };

  const podeAssumirChamado = () => {
    return chamado.status === 'aberto';
  };

  const podeFinalizarChamado = () => {
    if (chamado.status !== 'em_atendimento') {
      return false;
    }
    
    if (currentUser?.tipo === 'admin_geral') {
      return true;
    }
    
    if (currentUser?.tipo === 'tecnico_apoio') {
      return chamado.tecnico_id === currentUser?.id || chamado.tecnico_id === currentUser?.uid;
    }
    
    return true;
  };

  const identificacaoSala = formatarIdentificacaoSala(chamado.sala_numero, chamado.sala_nome);
  const solicitante = chamado.solicitante || chamado.professor_nome || 'Não informado';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        {/* Overlay */}
        <div 
          className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />

        {/* Modal Window */}
        <div className="inline-block align-bottom bg-slate-900 border border-slate-800 rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          {/* Header */}
          <div className="bg-slate-950 px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center">
              <div className={`
                w-3.5 h-3.5 rounded-full mr-3
                ${chamado.status === 'aberto' ? 'bg-red-500' : 
                  chamado.status === 'em_atendimento' ? 'bg-amber-500' : 'bg-emerald-500'}
              `} />
              <div>
                <h3 className="text-base font-black text-white">
                  Chamado #{chamado.id} — {identificacaoSala}
                </h3>
              </div>
            </div>
            
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white text-lg font-bold"
            >
              ✕
            </button>
          </div>

          {/* Conteúdo */}
          <div className="p-6 space-y-4">
            {/* Informações do solicitante e assunto */}
            <div className="bg-indigo-950/60 border border-indigo-800/60 rounded-xl p-3.5">
              <div className="flex items-center text-sm font-bold text-indigo-200 mb-1">
                <span className="mr-1.5 text-base">👤</span>
                <span>Solicitante: {solicitante}</span>
              </div>
              {chamado.titulo && (
                <div className="text-xs text-indigo-300 font-medium mt-1">
                  Assunto: <span className="font-bold text-white">{chamado.titulo}</span>
                </div>
              )}
            </div>

            {/* Informações básicas */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/50 p-3.5 rounded-xl border border-slate-800">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Status
                </label>
                <span className={`
                  inline-flex px-2.5 py-0.5 text-xs font-bold rounded-full
                  ${chamado.status === 'aberto' ? 'bg-red-950 text-red-300 border border-red-800' :
                    chamado.status === 'em_atendimento' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                    'bg-emerald-950 text-emerald-300 border border-emerald-800'}
                `}>
                  {chamado.status === 'aberto' ? 'Aberto' :
                   chamado.status === 'em_atendimento' ? 'Em Atendimento' : 'Finalizado'}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Prioridade
                </label>
                <span className={`
                  inline-flex px-2.5 py-0.5 text-xs font-bold rounded-full
                  ${verificarSeUrgente(chamado) ? 'bg-red-500 text-white animate-pulse font-black' : 'bg-indigo-950 text-indigo-300 border border-indigo-800'}
                `}>
                  {verificarSeUrgente(chamado) ? '🚨 Urgente' : '📋 Normal'}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Abertura
                </label>
                <p className="text-xs text-slate-200 font-medium">
                  {formatDateTime(chamado.tempo_abertura || chamado.created_at)}
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Tempo Total
                </label>
                <p className="text-xs text-amber-300 font-bold">
                  {calcularTempoTotal()}
                </p>
              </div>
            </div>

            {formatarNomeTecnico(chamado.tecnico_nome, chamado.tecnico_email) && (
              <div className="bg-emerald-950/40 border border-emerald-800/50 p-3 rounded-xl flex items-center text-xs text-emerald-300">
                <span className="mr-2">🛠️</span>
                <span className="font-bold">Assumido por: {formatarNomeTecnico(chamado.tecnico_nome, chamado.tecnico_email)}</span>
              </div>
            )}

            {/* Descrição */}
            {chamado.descricao && (
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Descrição do Problema
                </label>
                <div className="bg-slate-950/60 rounded-xl p-3.5 border border-slate-800">
                  <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {chamado.descricao}
                  </p>
                </div>
              </div>
            )}

            {/* Observações da Finalização */}
            {chamado.status === 'finalizado' && (chamado.solucao || chamado.categoria_resolucao) && (
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Resolução Registrada
                </label>
                <div className="bg-emerald-950/40 rounded-xl p-3.5 border border-emerald-800/50">
                  {chamado.categoria_resolucao && (
                    <span className="inline-block px-2 py-0.5 bg-emerald-900 text-emerald-200 text-xs font-bold rounded mb-1.5">
                      {chamado.categoria_resolucao}
                    </span>
                  )}
                  <p className="text-sm text-emerald-100 font-medium whitespace-pre-wrap">
                    {chamado.solucao || 'Atendimento finalizado com sucesso.'}
                  </p>
                </div>
              </div>
            )}

            {/* Formulário de Finalização */}
            {podeFinalizarChamado() && (
              <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-3">
                <label className="block text-xs font-bold text-amber-300 uppercase tracking-wider">
                  Classificação da Resolução *
                </label>
                <select
                  value={categoriaResolucao}
                  onChange={(e) => setCategoriaResolucao(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-medium text-white"
                  required
                >
                  <option value="">Selecione a categoria da resolução...</option>
                  {categoriasResolucao.map((categoria) => (
                    <option key={categoria} value={categoria}>
                      {categoria}
                    </option>
                  ))}
                </select>

                {categoriaResolucao === 'Outros' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Descreva o que foi feito: *
                    </label>
                    <textarea
                      value={observacaoPersonalizada}
                      onChange={(e) => setObservacaoPersonalizada(e.target.value)}
                      placeholder="Detalhes da solução do chamado..."
                      rows={3}
                      className="w-full px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-white placeholder-slate-500"
                      required
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer de Ações */}
          <div className="bg-slate-950 px-5 py-3.5 sm:flex sm:flex-row-reverse border-t border-slate-800 gap-2">
            {podeAssumirChamado() && (
              <button
                type="button"
                disabled={loading}
                onClick={handleAssumirChamado}
                className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-500/20 transition disabled:opacity-50"
              >
                {loading ? 'Assumindo...' : 'Assumir Chamado'}
              </button>
            )}

            {podeFinalizarChamado() && (
              <button
                type="button"
                disabled={loading}
                onClick={handleFinalizarChamado}
                className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-500/20 transition disabled:opacity-50"
              >
                {loading ? 'Finalizando...' : 'Finalizar Atendimento'}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="mt-2 sm:mt-0 w-full sm:w-auto px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold rounded-xl transition"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChamadoModal;