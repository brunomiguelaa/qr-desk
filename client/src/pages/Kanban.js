import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { chamadoService } from '../services/api';
import { useSocket } from '../contexts/SocketContext';
import { useNotification } from '../contexts/NotificationContext';
import { useAuth } from '../contexts/AuthContext';
import { verificarSeUrgente } from '../services/firestoreService';
import ChamadoCard from '../components/ChamadoCard';
import ChamadoModal from '../components/ChamadoModal';
import LoadingSpinner from '../components/LoadingSpinner';

const Kanban = () => {
  const [chamados, setChamados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedChamado, setSelectedChamado] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  const { socket, broadcastChannel } = useSocket();
  const { showError, showSuccess } = useNotification();
  const { user } = useAuth();

  useEffect(() => {
    loadChamados();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      loadChamados(false);
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (socket) {
      socket.on('novoChamado', handleNovoChamado);
      socket.on('chamadoAtualizado', handleChamadoAtualizado);
      socket.on('chamadoUrgente', handleChamadoUrgente);

      return () => {
        socket.off('novoChamado', handleNovoChamado);
        socket.off('chamadoAtualizado', handleChamadoAtualizado);
        socket.off('chamadoUrgente', handleChamadoUrgente);
      };
    }
  }, [socket]);

  useEffect(() => {
    if (broadcastChannel) {
      const handleBroadcastMessage = (event) => {
        const { type, data } = event.data;
        
        switch (type) {
          case 'novoChamado':
            handleNovoChamado(data);
            break;
          case 'chamadoAtualizado':
            handleChamadoAtualizado(data);
            break;
          case 'chamadoUrgente':
            handleChamadoUrgente(data);
            break;
          default:
            break;
        }
      };

      broadcastChannel.addEventListener('message', handleBroadcastMessage);

      return () => {
        broadcastChannel.removeEventListener('message', handleBroadcastMessage);
      };
    }
  }, [broadcastChannel]);

  const loadChamados = async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      }
      const response = await chamadoService.list({ limit: 1000 });
      setChamados(response.data.data.chamados || []);
    } catch (error) {
      console.error('Erro ao carregar chamados:', error);
      if (showLoading) {
        toast.error('Erro ao carregar chamados');
      }
      setChamados([]);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const refreshChamados = async () => {
    setRefreshing(true);
    await loadChamados(true);
    setRefreshing(false);
  };

  const handleNovoChamado = (data) => {
    setChamados(prev => [data, ...prev]);
  };

  const handleChamadoAtualizado = (data) => {
    setChamados(prev => 
      prev.map(chamado => 
        chamado.id === data.id ? { ...chamado, ...data } : chamado
      )
    );
  };

  const handleChamadoUrgente = (data) => {
    setChamados(prev => 
      prev.map(chamado => 
        chamado.id === data.id 
          ? { ...chamado, prioridade: 'urgente' }
          : chamado
      )
    );
  };

  const handleAssumirChamado = async (chamadoId) => {
    try {
      await chamadoService.assume(chamadoId, user?.nome || user?.displayName);
      showSuccess('Sucesso', 'Chamado assumido com sucesso');
      await refreshChamados();
    } catch (error) {
      showError('Erro', 'Não foi possível assumir o chamado');
    }
  };

  const handleFinalizarChamado = async (chamadoId, categoriaResolucao, solucao) => {
    try {
      await chamadoService.finish(chamadoId, categoriaResolucao, solucao);
      showSuccess('Sucesso', 'Chamado finalizado com sucesso');
      await refreshChamados();
      if (broadcastChannel) {
        broadcastChannel.postMessage({ type: 'dashboard_refresh' });
      }
      setModalOpen(false);
    } catch (error) {
      showError('Erro', 'Não foi possível finalizar o chamado');
    }
  };

  const openChamadoModal = (chamado) => {
    setSelectedChamado(chamado);
    setModalOpen(true);
  };

  const closeChamadoModal = () => {
    setSelectedChamado(null);
    setModalOpen(false);
  };

  const chamadosAbertos = (chamados || []).filter(c => c.status === 'aberto');
  const chamadosEmAtendimento = (chamados || []).filter(c => c.status === 'em_atendimento');
  const chamadosFinalizados = (chamados || []).filter(c => c.status === 'finalizado');

  const sortChamados = (lista) => {
    return [...lista].sort((a, b) => {
      const aUrgente = verificarSeUrgente(a);
      const bUrgente = verificarSeUrgente(b);
      if (aUrgente && !bUrgente) return -1;
      if (!aUrgente && bUrgente) return 1;
      return new Date(a.tempo_abertura || a.created_at) - new Date(b.tempo_abertura || b.created_at);
    });
  };

  if (loading) {
    return <LoadingSpinner text="Carregando painel de chamados..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header do Painel */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl shadow-md border border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white">Painel de Chamados</h1>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2 text-xs">
            <span className="bg-red-600 text-white font-bold px-3 py-1.5 rounded-xl shadow-sm">
              🔴 {chamadosAbertos.length} Abertos
            </span>
            <span className="bg-amber-500 text-white font-bold px-3 py-1.5 rounded-xl shadow-sm">
              ⏱️ {chamadosEmAtendimento.length} Em Atendimento
            </span>
            <span className="bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl shadow-sm">
              ✅ {chamadosFinalizados.length} Finalizados
            </span>
          </div>

          <button
            onClick={refreshChamados}
            disabled={refreshing}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition flex items-center shadow-sm disabled:opacity-50"
          >
            <span className={`mr-1.5 ${refreshing ? 'animate-spin' : ''}`}>🔄</span>
            {refreshing ? 'Atualizando...' : 'Atualizar'}
          </button>
        </div>
      </div>

      {/* Kanban Board com Fundos Dark Slate e Largura Fluida */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 min-w-0">
        {/* Coluna 1: ABERTOS */}
        <div className="rounded-2xl border-2 border-red-900/50 bg-slate-900/90 shadow-xl p-3.5 sm:p-4 flex flex-col min-w-0 overflow-hidden">
          <div className="bg-gradient-to-r from-red-600 to-rose-700 text-white p-3.5 rounded-xl shadow-md flex items-center justify-between mb-4">
            <h2 className="text-base font-black flex items-center">
              <span className="mr-2">🔴</span> Abertos ({chamadosAbertos.length})
            </h2>
            {chamadosAbertos.filter(c => verificarSeUrgente(c)).length > 0 && (
              <span className="bg-white text-red-700 text-xs font-black px-2.5 py-0.5 rounded-full shadow animate-pulse">
                {chamadosAbertos.filter(c => verificarSeUrgente(c)).length} Urgente
              </span>
            )}
          </div>
          
          <div className="space-y-3 flex-1 overflow-y-auto max-h-[700px] pr-1">
            {sortChamados(chamadosAbertos).map((chamado) => (
              <ChamadoCard
                key={chamado.id}
                chamado={chamado}
                onAssumirChamado={handleAssumirChamado}
                onOpenModal={openChamadoModal}
                currentUser={user}
              />
            ))}
            
            {chamadosAbertos.length === 0 && (
              <div className="text-center py-12 bg-slate-950/40 rounded-xl border border-slate-800 text-slate-400">
                <p className="font-bold text-slate-300">Nenhum chamado aberto</p>
                <p className="text-xs text-slate-500 mt-1">🎉 Tudo em dia!</p>
              </div>
            )}
          </div>
        </div>

        {/* Coluna 2: EM ATENDIMENTO */}
        <div className="rounded-2xl border-2 border-amber-900/50 bg-slate-900/90 shadow-xl p-3.5 sm:p-4 flex flex-col min-w-0 overflow-hidden">
          <div className="bg-gradient-to-r from-amber-500 to-yellow-600 text-white p-3.5 rounded-xl shadow-md flex items-center justify-between mb-4">
            <h2 className="text-base font-black flex items-center">
              <span className="mr-2">⏱️</span> Em Atendimento ({chamadosEmAtendimento.length})
            </h2>
          </div>
          
          <div className="space-y-3 flex-1 overflow-y-auto max-h-[700px] pr-1">
            {sortChamados(chamadosEmAtendimento).map((chamado) => (
              <ChamadoCard
                key={chamado.id}
                chamado={chamado}
                onFinalizarChamado={handleFinalizarChamado}
                onOpenModal={openChamadoModal}
                currentUser={user}
              />
            ))}
            
            {chamadosEmAtendimento.length === 0 && (
              <div className="text-center py-12 bg-slate-950/40 rounded-xl border border-slate-800 text-slate-400">
                <p className="font-bold text-slate-300">Nenhum chamado em atendimento</p>
                <p className="text-xs text-slate-500 mt-1">Pronto para novas demandas</p>
              </div>
            )}
          </div>
        </div>

        {/* Coluna 3: FINALIZADOS */}
        <div className="rounded-2xl border-2 border-emerald-900/50 bg-slate-900/90 shadow-xl p-3.5 sm:p-4 flex flex-col min-w-0 overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-3.5 rounded-xl shadow-md flex items-center justify-between mb-4">
            <h2 className="text-base font-black flex items-center">
              <span className="mr-2">✅</span> Finalizados ({chamadosFinalizados.length})
            </h2>
          </div>
          
          <div className="space-y-3 flex-1 overflow-y-auto max-h-[700px] pr-1">
            {chamadosFinalizados
              .slice(0, 15)
              .map((chamado) => (
                <ChamadoCard
                  key={chamado.id}
                  chamado={chamado}
                  onOpenModal={openChamadoModal}
                  currentUser={user}
                  readonly
                />
              ))}
            
            {chamadosFinalizados.length === 0 && (
              <div className="text-center py-12 bg-slate-950/40 rounded-xl border border-slate-800 text-slate-400">
                <p className="font-bold text-slate-300">Nenhum chamado finalizado</p>
                <p className="text-xs text-slate-500 mt-1">Os chamados concluídos aparecerão aqui</p>
              </div>
            )}
            
            {chamadosFinalizados.length > 15 && (
              <div className="text-center py-2">
                <span className="text-xs font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-800/60 px-3 py-1 rounded-full">
                  +{chamadosFinalizados.length - 15} chamados finalizados anteriores
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal do Chamado */}
      {modalOpen && selectedChamado && (
        <ChamadoModal
          chamado={selectedChamado}
          onClose={closeChamadoModal}
          onAssumirChamado={handleAssumirChamado}
          onFinalizarChamado={handleFinalizarChamado}
          currentUser={user}
        />
      )}
    </div>
  );
};

export default Kanban;
