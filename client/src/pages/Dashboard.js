import React, { useState, useEffect, useContext, useCallback } from 'react';
import { SocketContext } from '../contexts/SocketContext';
import { NotificationContext } from '../contexts/NotificationContext';
import { dashboardService } from '../services/api';
import { formatarIdentificacaoSala, formatarDuracaoMinutos } from '../services/firestoreService';
import LoadingSpinner from '../components/LoadingSpinner';

const Dashboard = () => {
  const { socket } = useContext(SocketContext);
  const { showNotification } = useContext(NotificationContext);

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [dashboardData, setDashboardData] = useState({
    overview: {
      abertos: 0,
      em_atendimento: 0,
      finalizados: 0,
      total_chamados: 0,
      urgentes: 0,
      total_urgentes: 0,
      total_rapidos: 0,
      chamado_mais_rapido: null,
      chamado_mais_demorado: null,
      total_salas: 0,
      tempo_medio_fechamento_minutos: null,
      tempo_medio_resposta_minutos: null,
      tempo_mais_rapido_minutos: null,
      tempo_mais_longo_minutos: null,
      taxa_resolucao: 100
    },
    rankingSalas: [],
    recorrencia: [],
    performanceTecnicos: [],
    estatisticasTempo: {},
    alertas: []
  });

  const [filtros, setFiltros] = useState({
    periodo: '30',
    sala_id: '',
    tecnico_id: ''
  });

  const carregarDashboard = useCallback(async (isInitialLoad = false) => {
    if (isInitialLoad) {
      setLoading(true);
    } else {
      setUpdating(true);
    }
    try {
      const results = await Promise.allSettled([
        dashboardService.getOverview({
          periodo: filtros.periodo,
          salaId: filtros.sala_id || undefined,
          tecnicoId: filtros.tecnico_id || undefined
        }),
        dashboardService.getEstatisticasTempo('semana'),
        dashboardService.getRelatorioRecorrencia(
          parseInt(filtros.periodo || '7', 10),
          10,
          {
            salaId: filtros.sala_id || undefined,
            tecnicoId: filtros.tecnico_id || undefined
          }
        )
      ]);

      const newDashboardData = {
        overview: {
          abertos: 0,
          em_atendimento: 0,
          finalizados: 0,
          total_chamados: 0,
          urgentes: 0,
          total_urgentes: 0,
          total_rapidos: 0,
          chamado_mais_rapido: null,
          chamado_mais_demorado: null,
          total_salas: 0,
          tempo_medio_fechamento_minutos: null,
          tempo_medio_resposta_minutos: null,
          tempo_mais_rapido_minutos: null,
          tempo_mais_longo_minutos: null,
          taxa_resolucao: 100
        },
        rankingSalas: [],
        recorrencia: [],
        performanceTecnicos: [],
        estatisticasTempo: {},
        alertas: []
      };

      if (results[0].status === 'fulfilled') {
        const raw = results[0].value.data;
        const ov = raw.overview || raw;
        newDashboardData.overview = {
          abertos: ov.abertos ?? 0,
          em_atendimento: ov.em_atendimento ?? ov.emAtendimento ?? 0,
          finalizados: ov.finalizados ?? 0,
          total_chamados: ov.total_chamados ?? ov.totalChamados ?? 0,
          urgentes: ov.total_urgentes ?? ov.urgentes ?? 0,
          total_urgentes: ov.total_urgentes ?? ov.urgentes ?? 0,
          total_rapidos: ov.total_rapidos ?? 0,
          chamado_mais_rapido: ov.chamado_mais_rapido || null,
          chamado_mais_demorado: ov.chamado_mais_demorado || null,
          total_salas: ov.total_salas ?? ov.totalSalas ?? 0,
          tempo_medio_fechamento_minutos: ov.tempo_medio_fechamento_minutos ?? ov.tempoMedioFechamentoMinutos ?? null,
          tempo_medio_resposta_minutos: ov.tempo_medio_resposta_minutos ?? ov.tempoMedioRespostaMinutos ?? null,
          tempo_mais_rapido_minutos: ov.tempo_mais_rapido_minutos ?? null,
          tempo_mais_longo_minutos: ov.tempo_mais_longo_minutos ?? null,
          taxa_resolucao: ov.taxa_resolucao ?? ov.taxaResolucao ?? 100
        };
        newDashboardData.rankingSalas = raw.rankingSalas || [];
        newDashboardData.recorrencia = raw.recorrencia || [];
        newDashboardData.alertas = raw.alertas || [];
      }

      if (results[1].status === 'fulfilled') {
        newDashboardData.estatisticasTempo = results[1].value.data || {};
      }

      if (results[2].status === 'fulfilled') {
        const recData = results[2].value.data;
        if (recData && recData.salas) {
          newDashboardData.recorrencia = recData.salas;
        } else if (Array.isArray(recData)) {
          newDashboardData.recorrencia = recData;
        }
      }

      setDashboardData(newDashboardData);
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error);
      showNotification({
        type: 'error',
        title: 'Erro',
        message: 'Erro ao carregar dados do dashboard'
      });
    } finally {
      setLoading(false);
      setUpdating(false);
    }
  }, [showNotification, filtros]);

  useEffect(() => {
    carregarDashboard(true);
  }, [filtros, carregarDashboard]);

  useEffect(() => {
    const interval = setInterval(() => {
      carregarDashboard(false);
    }, 30000);

    return () => clearInterval(interval);
  }, [carregarDashboard]);

  useEffect(() => {
    if (socket) {
      const handleChamadoUpdate = () => {
        carregarDashboard(false);
      };

      socket.on('dashboard_update', handleChamadoUpdate);
      socket.on('novoChamado', handleChamadoUpdate);
      socket.on('chamadoAtualizado', handleChamadoUpdate);

      return () => {
        socket.off('dashboard_update', handleChamadoUpdate);
        socket.off('novoChamado', handleChamadoUpdate);
        socket.off('chamadoAtualizado', handleChamadoUpdate);
      };
    }
  }, [socket, carregarDashboard]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.BroadcastChannel) {
      const channel = new BroadcastChannel('chamados_sync_channel');
      
      const handleMessage = (event) => {
        if (event.data?.type === 'dashboard_refresh' || event.data?.type === 'novoChamado' || event.data?.type === 'chamadoAtualizado') {
          carregarDashboard(false);
        }
      };

      channel.addEventListener('message', handleMessage);
      return () => {
        channel.removeEventListener('message', handleMessage);
        channel.close();
      };
    }
  }, [carregarDashboard]);

  const exportarRelatorio = async (tipo) => {
    try {
      const dados = await dashboardService.getRelatorioExportavel(filtros);
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dados, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `relatorio_${tipo}_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      showNotification({
        type: 'success',
        title: 'Sucesso',
        message: 'Relatório exportado com sucesso!'
      });
    } catch (error) {
      console.error('Erro ao exportar relatório:', error);
      showNotification({
        type: 'error',
        title: 'Erro',
        message: 'Erro ao exportar relatório'
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Carregando estatísticas gerais..." />
      </div>
    );
  }

  const { overview, rankingSalas, recorrencia, alertas } = dashboardData;
  const tempoMedioFechamento = formatarDuracaoMinutos(overview.tempo_medio_fechamento_minutos);
  const tempoMedioResposta = formatarDuracaoMinutos(overview.tempo_medio_resposta_minutos);
  const tempoMaisRapido = formatarDuracaoMinutos(overview.tempo_mais_rapido_minutos);

  return (
    <div className="space-y-6">
      {/* Header com Filtro de Período Ampliado */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 p-5 rounded-2xl shadow-md border border-slate-800">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-black text-white">Estatísticas Gerais</h1>
            {updating && (
              <div className="flex items-center space-x-2 text-indigo-400 bg-indigo-950/60 border border-indigo-800/60 px-2.5 py-1 rounded-full">
                <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-indigo-400"></div>
                <span className="text-xs font-semibold">Atualizando...</span>
              </div>
            )}
          </div>
        </div>

        {/* Filtros */}
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <select
            value={filtros.periodo}
            onChange={(e) => setFiltros(prev => ({ ...prev, periodo: e.target.value }))}
            className="min-w-[190px] px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm cursor-pointer"
          >
            <option value="7">Últimos 7 dias</option>
            <option value="30">Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
            <option value="365">Último ano</option>
          </select>

          <button
            onClick={() => carregarDashboard(false)}
            disabled={updating}
            className="p-2.5 bg-slate-800 border border-slate-700 rounded-xl hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white shadow-sm disabled:opacity-50 transition"
            title="Atualizar dados"
          >
            <span className={`inline-block text-base ${updating ? 'animate-spin' : ''}`}>🔄</span>
          </button>
        </div>
      </div>

      {/* Alertas Ativos */}
      {alertas && alertas.length > 0 && (
        <div className="bg-red-950/60 border border-red-800/80 rounded-2xl p-4 shadow-md">
          <h3 className="text-base font-bold text-red-300 mb-2 flex items-center">
            <span className="mr-2">🚨</span> Alertas de Chamados Urgentes
          </h3>
          <div className="space-y-1.5">
            {alertas.map((alerta, index) => (
              <div key={index} className="text-sm font-semibold text-red-200 flex items-center">
                <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                {alerta.mensagem}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4 Cards de Overview com Cores Vivas e Fundo Escuro */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* 1º Card: Chamados Abertos */}
        <div className="bg-gradient-to-br from-red-600 to-rose-700 text-white rounded-2xl shadow-lg p-5 border border-red-500 hover:shadow-xl transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-red-100">Chamados Abertos</p>
              <p className="text-3xl font-black text-white mt-1">{overview.abertos || 0}</p>
            </div>
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-xl shadow-inner">
              🔴
            </div>
          </div>
          <div className="mt-3 text-xs text-red-100 font-medium">
            Aguardando atendimento técnico
          </div>
        </div>

        {/* 2º Card: Em Atendimento */}
        <div className="bg-gradient-to-br from-amber-500 to-yellow-600 text-white rounded-2xl shadow-lg p-5 border border-amber-400 hover:shadow-xl transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-100">Em Atendimento</p>
              <p className="text-3xl font-black text-white mt-1">{overview.em_atendimento || 0}</p>
            </div>
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-xl shadow-inner">
              ⏱️
            </div>
          </div>
          <div className="mt-3 text-xs text-amber-100 font-medium">
            Chamados sendo atendidos
          </div>
        </div>

        {/* 3º Card: Finalizados */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-2xl shadow-lg p-5 border border-emerald-500 hover:shadow-xl transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">Finalizados</p>
              <p className="text-3xl font-black text-white mt-1">{overview.finalizados || 0}</p>
            </div>
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-xl shadow-inner">
              ✅
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs border-t border-white/20 pt-2 text-emerald-100 font-medium">
            <span>Tempo Médio Fechamento:</span>
            <span className="font-extrabold bg-white/25 px-2 py-0.5 rounded text-white shadow-sm">
              {tempoMedioFechamento}
            </span>
          </div>
        </div>

        {/* 4º Card: Total de Chamados */}
        <div className="bg-gradient-to-br from-slate-700 to-gray-800 text-white rounded-2xl shadow-lg p-5 border border-slate-600 hover:shadow-xl transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Total de Chamados</p>
              <p className="text-3xl font-black text-white mt-1">{overview.total_chamados || 0}</p>
            </div>
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-xl shadow-inner">
              📋
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs border-t border-white/20 pt-2 text-slate-200 font-medium">
            <span>Tempo Médio Resolução:</span>
            <span className="font-extrabold bg-white/25 px-2 py-0.5 rounded text-white shadow-sm">
              {tempoMedioFechamento}
            </span>
          </div>
        </div>
      </div>

      {/* SEÇÃO ANALÍTICA: Recordes de Resolução & Urgências */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-950 rounded-2xl shadow-xl text-white p-5 sm:p-6 border border-slate-800">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-5 border-b border-slate-800 pb-4 gap-2">
          <div>
            <h3 className="text-lg font-black text-white flex items-center">
              <span className="mr-2.5 text-xl">⚡</span> Desempenho de Resolução & Urgências
            </h3>
          </div>
          <div className="text-xs font-bold bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl border border-slate-700">
            Período: {filtros.periodo === '7' ? '7 dias' : `${filtros.periodo} dias`}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Chamado Mais Rápido Fechado */}
          <div className="bg-gradient-to-br from-emerald-950/80 to-teal-950/60 rounded-2xl p-4 border border-emerald-500/40 shadow-lg shadow-emerald-950/30 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">Mais Rápido Fechado</span>
                <span className="text-xl">🚀</span>
              </div>
              <div className="text-3xl font-black mt-2 text-emerald-400">
                {overview.chamado_mais_rapido?.duracao_formatada || (overview.tempo_mais_rapido_minutos ? formatarDuracaoMinutos(overview.tempo_mais_rapido_minutos) : (overview.finalizados > 0 ? '< 5 min' : 'N/A'))}
              </div>
              <p className="text-[11px] text-emerald-200 mt-1 font-medium">
                Recorde de menor tempo de fechamento
              </p>
            </div>
            
            {overview.chamado_mais_rapido && (
              <div className="mt-3 pt-2.5 border-t border-emerald-800/40 text-xs">
                <p className="truncate">
                  <span className="text-indigo-400 font-black">
                    {overview.chamado_mais_rapido.sala_numero ? `Sala ${overview.chamado_mais_rapido.sala_numero}` : 'Sala S/N'}
                  </span>
                  {overview.chamado_mais_rapido.sala_nome && (
                    <span className="text-white font-bold"> — {overview.chamado_mais_rapido.sala_nome}</span>
                  )}
                </p>
                <p className="text-[11px] text-emerald-300/80 truncate mt-0.5">
                  {overview.chamado_mais_rapido.titulo || 'Chamado resolvido'}
                </p>
              </div>
            )}
          </div>

          {/* Card 2: Chamado Mais Demorado Fechado */}
          <div className="bg-gradient-to-br from-amber-950/80 to-slate-950/80 rounded-2xl p-4 border border-amber-500/40 shadow-lg shadow-amber-950/30 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">Mais Demorado Fechado</span>
                <span className="text-xl">⏳</span>
              </div>
              <div className="text-3xl font-black mt-2 text-amber-400">
                {overview.chamado_mais_demorado?.duracao_formatada || (overview.tempo_mais_longo_minutos ? formatarDuracaoMinutos(overview.tempo_mais_longo_minutos) : (overview.finalizados > 0 ? tempoMedioFechamento : 'N/A'))}
              </div>
              <p className="text-[11px] text-amber-200 mt-1 font-medium">
                Maior tempo registrado para solução
              </p>
            </div>
            
            {overview.chamado_mais_demorado && (
              <div className="mt-3 pt-2.5 border-t border-amber-800/40 text-xs">
                <p className="truncate">
                  <span className="text-indigo-400 font-black">
                    {overview.chamado_mais_demorado.sala_numero ? `Sala ${overview.chamado_mais_demorado.sala_numero}` : 'Sala S/N'}
                  </span>
                  {overview.chamado_mais_demorado.sala_nome && (
                    <span className="text-white font-bold"> — {overview.chamado_mais_demorado.sala_nome}</span>
                  )}
                </p>
                <p className="text-[11px] text-amber-300/80 truncate mt-0.5">
                  {overview.chamado_mais_demorado.titulo || 'Chamado complexo'}
                </p>
              </div>
            )}
          </div>

          {/* Card 3: Quantidade de Chamados Rápidos */}
          <div className="bg-gradient-to-br from-indigo-950/80 to-slate-950/80 rounded-2xl p-4 border border-indigo-500/40 shadow-lg shadow-indigo-950/30 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Chamados Rápidos</span>
                <span className="text-xl">⚡</span>
              </div>
              <div className="text-3xl font-black mt-2 text-indigo-400">
                {overview.total_rapidos || 0}
              </div>
              <p className="text-[11px] text-indigo-200 mt-1 font-medium">
                Resolvidos em até 15 minutos
              </p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-indigo-800/40 text-xs text-indigo-300 font-medium">
              <span>{overview.finalizados > 0 ? `${Math.round(((overview.total_rapidos || 0) / overview.finalizados) * 100)}% dos finalizados` : 'Atendimentos ágeis'}</span>
            </div>
          </div>

          {/* Card 4: Quantidade de Chamados Urgentes */}
          <div className="bg-gradient-to-br from-red-950/80 to-rose-950/60 rounded-2xl p-4 border border-red-500/50 shadow-lg shadow-red-950/30 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-red-300 uppercase tracking-wider">Chamados Urgentes</span>
                <span className="text-xl">🚨</span>
              </div>
              <div className="text-3xl font-black mt-2 text-red-400">
                {overview.total_urgentes || overview.urgentes || 0}
              </div>
              <p className="text-[11px] text-red-200 mt-1 font-medium">
                Prioridade alta ou espera &gt;30min
              </p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-red-800/40 text-xs text-red-300 font-medium">
              <span>{overview.total_chamados > 0 ? `${Math.round(((overview.total_urgentes || overview.urgentes || 0) / overview.total_chamados) * 100)}% de todos os chamados` : 'Total com urgência'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* SEÇÃO 1: Eficiência e Tempos Médios de Atendimento */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 rounded-2xl shadow-xl text-white p-6 border border-indigo-800/40">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-2 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-lg font-bold flex items-center text-white">
              <span className="mr-2 text-xl">⏱️</span> Eficiência e Tempos Médios de Atendimento
            </h3>
          </div>
          <div className="text-xs font-bold bg-white/10 px-3 py-1.5 rounded-lg text-indigo-100 border border-white/10">
            Filtro: {filtros.periodo === '7' ? '7 dias' : `${filtros.periodo} dias`}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-200 uppercase tracking-wider">Tempo Médio Fechamento</span>
              <span className="text-lg">🎯</span>
            </div>
            <div className="text-2xl font-black mt-2 text-white">
              {tempoMedioFechamento}
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              Duração média da abertura à conclusão
            </p>
          </div>

          <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-200 uppercase tracking-wider">Tempo até Assumir</span>
              <span className="text-lg">⚡</span>
            </div>
            <div className="text-2xl font-black mt-2 text-amber-300">
              {tempoMedioResposta}
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              Tempo até o técnico iniciar o atendimento
            </p>
          </div>

          <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-200 uppercase tracking-wider">Taxa de Resolução</span>
              <span className="text-lg">📈</span>
            </div>
            <div className="text-2xl font-black mt-2 text-emerald-300">
              {overview.taxa_resolucao}%
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              Percentual de chamados finalizados
            </p>
          </div>

          <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-200 uppercase tracking-wider">Mais Rápido</span>
              <span className="text-lg">🚀</span>
            </div>
            <div className="text-2xl font-black mt-2 text-indigo-300">
              {overview.tempo_mais_rapido_minutos ? tempoMaisRapido : '< 5 min'}
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              Menor tempo registrado para solução
            </p>
          </div>
        </div>
      </div>

      {/* SEÇÃO 2: Ranking de Salas */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 rounded-2xl shadow-xl text-white p-6 border border-indigo-800/40">
        <div className="flex justify-between items-center mb-5 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center">
              <span className="mr-2 text-xl">🏆</span> Ranking de Chamados por Sala (Top 3)
            </h3>
          </div>
        </div>

        {rankingSalas && rankingSalas.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {rankingSalas.slice(0, 3).map((sala, index) => {
              return (
                <div 
                  key={index} 
                  className="flex items-center justify-between p-5 sm:p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 hover:bg-white/10 transition shadow-lg min-w-0"
                >
                  <div className="flex items-center space-x-3.5 overflow-hidden pr-2 min-w-0">
                    <span className={`
                      w-10 h-10 flex-shrink-0 rounded-2xl flex items-center justify-center text-sm font-black shadow-md
                      ${index === 0 ? 'bg-amber-400 text-gray-900 shadow-amber-500/30' : index === 1 ? 'bg-slate-200 text-gray-900 shadow-slate-300/30' : 'bg-indigo-500 text-white shadow-indigo-500/30'}
                    `}>
                      {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                    </span>
                    <div className="truncate min-w-0">
                      <p className="text-sm truncate">
                        <span className="text-indigo-400 font-black">
                          {sala.numero ? `Sala ${sala.numero}` : 'Sala S/N'}
                        </span>
                        {sala.nome && (
                          <span className="text-white font-bold"> — {sala.nome}</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5 font-medium">
                        {sala.finalizados || 0} resolvidos • {sala.abertos || 0} abertos
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 pl-2">
                    <p className="font-black text-indigo-300 text-2xl leading-tight">{sala.total_chamados || 0}</p>
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">chamados</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-slate-400 text-sm">
            Nenhum chamado registrado no período selecionado.
          </div>
        )}
      </div>

      {/* SEÇÃO 3: Recorrência & Diagnóstico Preventivo */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 rounded-2xl shadow-xl text-white p-6 border border-indigo-800/40">
        <div className="flex justify-between items-center mb-5 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center">
              <span className="mr-2 text-xl">🔄</span> Recorrência & Diagnóstico Preventivo
            </h3>
            <p className="text-xs text-indigo-200 mt-0.5">Identificação e diagnóstico de problemas frequentes por local</p>
          </div>
        </div>

        {recorrencia && recorrencia.length > 0 ? (
          <div className="overflow-x-auto border border-white/10 rounded-xl bg-slate-950/40 backdrop-blur-sm">
            <table className="min-w-full divide-y divide-white/10 text-sm">
              <thead className="bg-white/5">
                <tr>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-indigo-200 uppercase tracking-wider">Sala</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-indigo-200 uppercase tracking-wider">Diagnóstico / Sugestão Técnica</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-indigo-200 uppercase tracking-wider">Principal Ocorrência</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-indigo-200 uppercase tracking-wider">Prioridade</th>
                  <th className="px-5 py-3.5 text-center text-xs font-bold text-indigo-200 uppercase tracking-wider">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {recorrencia.map((item, index) => {
                  return (
                    <tr key={index} className="hover:bg-white/5 transition">
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="text-indigo-400 font-black">
                          {item.numero ? `Sala ${item.numero}` : 'Sala S/N'}
                        </span>
                        {item.nome && (
                          <span className="text-white font-bold"> — {item.nome}</span>
                        )}
                      </td>
                      <td className="px-5 py-4 max-w-sm">
                        <div className="text-slate-200 font-medium text-xs leading-relaxed">{item.sugestao}</div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="inline-flex px-3 py-1 text-xs font-bold rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 shadow-sm">
                          {item.categoria_principal}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={`
                          inline-flex px-3 py-1 text-xs font-black rounded-full shadow-sm
                          ${item.prioridade_manutencao === 'alta' ? 'bg-red-500 text-white' : 
                            item.prioridade_manutencao === 'media' ? 'bg-amber-500 text-white' : 'bg-emerald-500 text-white'}
                        `}>
                          {item.prioridade_manutencao === 'alta' ? 'Alta' : 
                           item.prioridade_manutencao === 'media' ? 'Média' : 'Baixa'}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-center font-black text-indigo-300 text-base">
                        {item.total_chamados}x
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-slate-400 text-sm">
            Nenhuma recorrência crítica identificada até o momento.
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
