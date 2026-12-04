import React, { useState, useEffect } from 'react';
import { useNotification } from '../contexts/NotificationContext';
import { salaService, userService, chamadoService } from '../services/api';
import { 
  formatarIdentificacaoSala, 
  formatarNomeTecnico, 
  verificarSeUrgente 
} from '../services/firestoreService';

const Relatorios = () => {
  const { showError, showSuccess } = useNotification();

  const [loading, setLoading] = useState(false);
  const [salas, setSalas] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);
  const [relatorioData, setRelatorioData] = useState([]);
  const [gerado, setGerado] = useState(false);
  
  const [filtros, setFiltros] = useState({
    data_inicio: '',
    data_fim: '',
    sala_id: '',
    tecnico_id: '',
    status: '',
    prioridade: ''
  });

  const filtrarChamados = async (filtrosAtuais, salasLista = salas, tecnicosLista = tecnicos) => {
    try {
      setLoading(true);
      const response = await chamadoService.list({ limit: 1000 });
      let lista = response.data?.data?.chamados || response.data?.chamados || [];

      // 1. Filtro de Data Início
      if (filtrosAtuais.data_inicio) {
        const dataInicio = new Date(filtrosAtuais.data_inicio + 'T00:00:00');
        lista = lista.filter(c => {
          const dataChamado = new Date(c.tempo_abertura || c.created_at);
          return !isNaN(dataChamado.getTime()) ? dataChamado >= dataInicio : true;
        });
      }

      // 2. Filtro de Data Fim
      if (filtrosAtuais.data_fim) {
        const dataFim = new Date(filtrosAtuais.data_fim + 'T23:59:59');
        lista = lista.filter(c => {
          const dataChamado = new Date(c.tempo_abertura || c.created_at);
          return !isNaN(dataChamado.getTime()) ? dataChamado <= dataFim : true;
        });
      }

      // 3. Filtro de Sala
      if (filtrosAtuais.sala_id) {
        const salaObj = (salasLista || []).find(s => s.id === filtrosAtuais.sala_id || s.numero === filtrosAtuais.sala_id);
        lista = lista.filter(c => {
          return c.sala_id === filtrosAtuais.sala_id ||
                 c.sala?.id === filtrosAtuais.sala_id ||
                 (salaObj && (
                   c.sala_numero === salaObj.numero ||
                   c.sala_id === salaObj.id ||
                   c.sala_nome === salaObj.nome
                 ));
        });
      }

      // 4. Filtro de Técnico
      if (filtrosAtuais.tecnico_id) {
        const tecnicoObj = (tecnicosLista || []).find(t => t.id === filtrosAtuais.tecnico_id || t.uid === filtrosAtuais.tecnico_id);
        lista = lista.filter(c => {
          if (c.tecnico_id === filtrosAtuais.tecnico_id || c.tecnico_uid === filtrosAtuais.tecnico_id) {
            return true;
          }
          if (tecnicoObj) {
            const nomeFormatadoTecnico = formatarNomeTecnico(tecnicoObj.nome, tecnicoObj.email);
            const nomeFormatadoChamado = formatarNomeTecnico(c.tecnico_nome, c.tecnico_email);
            if (nomeFormatadoTecnico && nomeFormatadoChamado && nomeFormatadoTecnico === nomeFormatadoChamado) {
              return true;
            }
            if (c.tecnico_email && tecnicoObj.email && c.tecnico_email.toLowerCase() === tecnicoObj.email.toLowerCase()) {
              return true;
            }
          }
          return false;
        });
      }

      // 5. Filtro de Status
      if (filtrosAtuais.status) {
        if (filtrosAtuais.status === 'finalizado') {
          lista = lista.filter(c => c.status === 'finalizado' || c.status === 'fechado');
        } else if (filtrosAtuais.status === 'em_atendimento') {
          lista = lista.filter(c => c.status === 'em_atendimento' || c.status === 'em_andamento');
        } else if (filtrosAtuais.status === 'aberto') {
          lista = lista.filter(c => c.status === 'aberto');
        } else {
          lista = lista.filter(c => c.status === filtrosAtuais.status);
        }
      }

      // 6. Filtro de Prioridade
      if (filtrosAtuais.prioridade) {
        if (filtrosAtuais.prioridade === 'urgente') {
          lista = lista.filter(c => verificarSeUrgente(c));
        } else if (filtrosAtuais.prioridade === 'normal') {
          lista = lista.filter(c => !verificarSeUrgente(c));
        } else {
          lista = lista.filter(c => c.prioridade === filtrosAtuais.prioridade);
        }
      }

      setRelatorioData(lista);
      setGerado(true);
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      showError('Erro', 'Não foi possível processar os filtros do relatório');
    } finally {
      setLoading(false);
    }
  };

  // Carregar inicial UMA ÚNICA VEZ
  useEffect(() => {
    const carregarTudo = async () => {
      try {
        setLoading(true);
        const [salasResponse, usuariosResponse] = await Promise.all([
          salaService.listar(),
          userService.listar()
        ]);
        
        const salasData = salasResponse.data?.salas || salasResponse.data || [];
        const tecnicosData = usuariosResponse.data?.usuarios || usuariosResponse.data || [];

        const salasArr = Array.isArray(salasData) ? salasData : [];
        const tecnicosArr = Array.isArray(tecnicosData) ? tecnicosData : [];

        setSalas(salasArr);
        setTecnicos(tecnicosArr);

        const hoje = new Date();
        const trintaDiasAtras = new Date();
        trintaDiasAtras.setDate(hoje.getDate() - 30);
        
        const filtrosIniciais = {
          data_inicio: trintaDiasAtras.toISOString().split('T')[0],
          data_fim: hoje.toISOString().split('T')[0],
          sala_id: '',
          tecnico_id: '',
          status: '',
          prioridade: ''
        };

        setFiltros(filtrosIniciais);
        await filtrarChamados(filtrosIniciais, salasArr, tecnicosArr);
      } catch (error) {
        console.error('Erro no carregamento inicial:', error);
        setLoading(false);
      }
    };

    carregarTudo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFiltroChange = (e) => {
    const { name, value } = e.target;
    setFiltros(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const gerarRelatorio = () => {
    filtrarChamados(filtros);
    showSuccess('Relatório Atualizado', 'Filtros aplicados com sucesso');
  };

  const limparFiltros = () => {
    const hoje = new Date();
    const trintaDiasAtras = new Date();
    trintaDiasAtras.setDate(hoje.getDate() - 30);

    const filtrosLimpos = {
      data_inicio: trintaDiasAtras.toISOString().split('T')[0],
      data_fim: hoje.toISOString().split('T')[0],
      sala_id: '',
      tecnico_id: '',
      status: '',
      prioridade: ''
    };

    setFiltros(filtrosLimpos);
    filtrarChamados(filtrosLimpos);
    showSuccess('Filtros Redefinidos', 'Exibindo dados dos últimos 30 dias');
  };

  const exportarCSV = () => {
    if (relatorioData.length === 0) {
      showError('Sem Dados', 'Gere um relatório com dados antes de exportar.');
      return;
    }

    const headers = ['ID', 'Sala', 'Solicitante', 'Assunto / Descrição', 'Status', 'Prioridade', 'Data Abertura', 'Assumido por', 'Resolução'];
    const rows = relatorioData.map(c => [
      c.id,
      formatarIdentificacaoSala(c.sala_numero, c.sala_nome),
      c.solicitante || 'Não informado',
      c.titulo || c.descricao || '',
      c.status === 'aberto' ? 'Aberto' : c.status === 'em_atendimento' ? 'Em Atendimento' : 'Finalizado',
      verificarSeUrgente(c) ? 'Urgente' : 'Normal',
      c.created_at || c.tempo_abertura || '',
      formatarNomeTecnico(c.tecnico_nome, c.tecnico_email) || 'Não atribuído',
      c.categoria_resolucao || c.solucao || ''
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [headers.join(';'), ...rows.map(e => e.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(';'))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `relatorio_chamados_${filtros.data_inicio || 'todos'}_a_${filtros.data_fim || 'todos'}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const total = relatorioData.length;
  const finalizados = relatorioData.filter(c => c.status === 'finalizado' || c.status === 'fechado').length;
  const abertos = relatorioData.filter(c => c.status === 'aberto').length;
  const emAtendimento = relatorioData.filter(c => c.status === 'em_atendimento' || c.status === 'em_andamento').length;

  return (
    <div className="space-y-6">
      {/* Header Limpo com apenas 'Relatórios' */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 p-5 rounded-2xl shadow-md border border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white">Relatórios</h1>
        </div>
        
        {gerado && relatorioData.length > 0 && (
          <button
            onClick={exportarCSV}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-md shadow-emerald-500/20 transition flex items-center"
          >
            <span className="mr-1.5 text-base">📊</span> Exportar CSV / Planilha
          </button>
        )}
      </div>

      {/* Painel de Filtros */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 rounded-2xl shadow-xl text-white p-5 sm:p-6 border border-indigo-800/40">
        <h3 className="text-base font-bold text-white mb-4 flex items-center">
          <span className="mr-2 text-lg">🔍</span> Parâmetros de Filtro
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-indigo-200 uppercase tracking-wider mb-1.5">
              Data Início
            </label>
            <input
              type="date"
              name="data_inicio"
              value={filtros.data_inicio}
              onChange={handleFiltroChange}
              className="w-full px-3.5 py-2.5 bg-slate-950/60 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-200 uppercase tracking-wider mb-1.5">
              Data Fim
            </label>
            <input
              type="date"
              name="data_fim"
              value={filtros.data_fim}
              onChange={handleFiltroChange}
              className="w-full px-3.5 py-2.5 bg-slate-950/60 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-200 uppercase tracking-wider mb-1.5">
              Filtrar por Sala
            </label>
            <select
              name="sala_id"
              value={filtros.sala_id}
              onChange={handleFiltroChange}
              className="w-full px-3.5 py-2.5 bg-slate-950/80 text-white border border-slate-700 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="">Todas as salas</option>
              {salas.map((s) => (
                <option key={s.id} value={s.id}>
                  {formatarIdentificacaoSala(s.numero, s.nome)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-200 uppercase tracking-wider mb-1.5">
              Técnico Responsável
            </label>
            <select
              name="tecnico_id"
              value={filtros.tecnico_id}
              onChange={handleFiltroChange}
              className="w-full px-3.5 py-2.5 bg-slate-950/80 text-white border border-slate-700 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="">Todos os técnicos</option>
              {tecnicos.map((t) => (
                <option key={t.id} value={t.id}>
                  {formatarNomeTecnico(t.nome, t.email)} ({t.tipo === 'admin_geral' ? 'Admin' : 'Técnico'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-200 uppercase tracking-wider mb-1.5">
              Status do Chamado
            </label>
            <select
              name="status"
              value={filtros.status}
              onChange={handleFiltroChange}
              className="w-full px-3.5 py-2.5 bg-slate-950/80 text-white border border-slate-700 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="">Todos os status</option>
              <option value="aberto">🔴 Abertos</option>
              <option value="em_atendimento">⏱️ Em Atendimento</option>
              <option value="finalizado">✅ Finalizados</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-indigo-200 uppercase tracking-wider mb-1.5">
              Prioridade
            </label>
            <select
              name="prioridade"
              value={filtros.prioridade}
              onChange={handleFiltroChange}
              className="w-full px-3.5 py-2.5 bg-slate-950/80 text-white border border-slate-700 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="">Todas as prioridades</option>
              <option value="urgente">🚨 Urgente (ou &gt;30 min)</option>
              <option value="normal">📋 Normal</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={limparFiltros}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-sm transition"
          >
            Limpar Filtros
          </button>
          <button
            type="button"
            onClick={gerarRelatorio}
            disabled={loading}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl text-sm shadow-md shadow-indigo-500/25 transition flex items-center disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Filtrando...
              </span>
            ) : (
              '⚡ Filtrar / Atualizar'
            )}
          </button>
        </div>
      </div>

      {/* KPI Cards dos Resultados */}
      {gerado && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-gradient-to-br from-slate-700 to-gray-800 text-white rounded-2xl shadow-lg p-5 border border-slate-600">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Total Encontrado</p>
            <p className="text-3xl font-black text-white mt-1">{total}</p>
          </div>

          <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-2xl shadow-lg p-5 border border-emerald-500">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">Finalizados</p>
            <p className="text-3xl font-black text-white mt-1">{finalizados}</p>
          </div>

          <div className="bg-gradient-to-br from-amber-500 to-yellow-600 text-white rounded-2xl shadow-lg p-5 border border-amber-400">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-100">Em Atendimento</p>
            <p className="text-3xl font-black text-white mt-1">{emAtendimento}</p>
          </div>

          <div className="bg-gradient-to-br from-red-600 to-rose-700 text-white rounded-2xl shadow-lg p-5 border border-red-500">
            <p className="text-xs font-bold uppercase tracking-wider text-red-100">Abertos</p>
            <p className="text-3xl font-black text-white mt-1">{abertos}</p>
          </div>
        </div>
      )}

      {/* Tabela de Resultados Dark Slate com Cores Padronizadas */}
      {gerado && (
        <div className="bg-slate-900 rounded-2xl shadow-md border border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-slate-800 flex justify-between items-center">
            <h3 className="font-extrabold text-white text-base">
              📋 Listagem Detalhada dos Chamados ({relatorioData.length})
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-800 text-sm">
              <thead className="bg-slate-950/70">
                <tr>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase">Sala</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase">Solicitante</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase">Assunto / Descrição</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase">Prioridade</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase">Status</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase">Resolução</th>
                  <th className="px-5 py-3.5 text-left text-xs font-bold text-slate-400 uppercase">Assumido por</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {relatorioData.map((c) => {
                  const ehUrgente = verificarSeUrgente(c);
                  const nomeTecnico = formatarNomeTecnico(c.tecnico_nome, c.tecnico_email);

                  return (
                    <tr key={c.id} className="hover:bg-slate-800/60 transition">
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="text-indigo-400 font-black">
                          {c.sala_numero ? `Sala ${c.sala_numero}` : 'Sala S/N'}
                        </span>
                        {c.sala_nome && (
                          <span className="text-white font-bold"> — {c.sala_nome}</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap font-medium text-slate-200">
                        👤 {c.solicitante || 'Não informado'}
                      </td>
                      <td className="px-5 py-3.5 max-w-xs">
                        <div className="font-bold text-white text-xs truncate">{c.titulo}</div>
                        <div className="text-slate-400 text-xs line-clamp-1">{c.descricao}</div>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className={`
                          inline-flex px-2.5 py-0.5 text-xs font-bold rounded-full
                          ${ehUrgente ? 'bg-red-950/80 text-red-300 border border-red-800/80 font-black' : 'bg-indigo-950/60 text-indigo-300 border border-indigo-800/60'}
                        `}>
                          {ehUrgente ? '🚨 Urgente' : '📋 Normal'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className={`
                          inline-flex px-2.5 py-1 text-xs font-bold rounded-full
                          ${c.status === 'aberto' ? 'bg-red-950/80 text-red-300 border border-red-800/60' :
                            c.status === 'em_atendimento' ? 'bg-amber-950/80 text-amber-300 border border-amber-800/60' : 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60'}
                        `}>
                          {c.status === 'aberto' ? 'Aberto' : c.status === 'em_atendimento' ? 'Em Atendimento' : 'Finalizado'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 max-w-xs">
                        {c.categoria_resolucao || c.solucao ? (
                          <span className="inline-block px-2.5 py-0.5 bg-indigo-950/80 text-indigo-300 text-xs font-bold rounded-lg border border-indigo-800/60">
                            {c.categoria_resolucao || c.solucao}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-xs">Pendente</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs text-emerald-300 font-medium">
                        {nomeTecnico ? (
                          <span className="inline-flex items-center bg-emerald-950/60 border border-emerald-800/50 px-2 py-1 rounded-lg">
                            <span className="mr-1">🛠️</span>
                            <strong>{nomeTecnico}</strong>
                          </span>
                        ) : (
                          <span className="text-slate-500">Nenhum</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {relatorioData.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <div className="text-3xl mb-2">🔍</div>
              <p className="font-bold text-slate-300">Nenhum chamado encontrado para os filtros selecionados</p>
              <p className="text-xs text-slate-500 mt-1">Experimente alterar as datas ou limpar alguns filtros</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Relatorios;