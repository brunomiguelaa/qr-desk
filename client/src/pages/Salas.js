import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { NotificationContext } from '../contexts/NotificationContext';
import { salaService } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const Salas = () => {
  const { user } = useContext(AuthContext);
  const { showNotification } = useContext(NotificationContext);

  const [salas, setSalas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [salaEditando, setSalaEditando] = useState(null);
  const [filtro, setFiltro] = useState('');
  
  const [formData, setFormData] = useState({
    numero: '',
    nome: '',
    descricao: '',
    ativo: true
  });

  useEffect(() => {
    carregarSalas();
  }, []);

  const carregarSalas = async () => {
    try {
      setLoading(true);
      const response = await salaService.listar();
      setSalas(response.data || []);
    } catch (error) {
      console.error('Erro ao carregar salas:', error);
      setSalas([]);
      showNotification({
        type: 'error',
        title: 'Erro',
        message: 'Erro ao carregar salas'
      });
    } finally {
      setLoading(false);
    }
  };

  const abrirModal = (sala = null) => {
    if (sala) {
      setSalaEditando(sala);
      setFormData({
        numero: sala.numero,
        nome: sala.nome,
        descricao: sala.descricao || '',
        ativo: sala.ativo !== undefined ? sala.ativo : true
      });
    } else {
      setSalaEditando(null);
      setFormData({
        numero: '',
        nome: '',
        descricao: '',
        ativo: true
      });
    }
    setModalAberto(true);
  };

  const fecharModal = () => {
    setModalAberto(false);
    setSalaEditando(null);
    setFormData({
      numero: '',
      nome: '',
      descricao: '',
      ativo: true
    });
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.numero.trim() && !formData.nome.trim()) {
      showNotification({
        type: 'error',
        title: 'Campos Obrigatórios',
        message: 'Por favor, informe ao menos o número ou nome da sala.'
      });
      return;
    }

    try {
      if (salaEditando) {
        await salaService.atualizar(salaEditando.id, formData);
        showNotification({
          type: 'success',
          title: 'Sucesso',
          message: 'Sala atualizada com sucesso!'
        });
      } else {
        await salaService.criar(formData);
        showNotification({
          type: 'success',
          title: 'Sucesso',
          message: 'Sala criada com sucesso!'
        });
      }
      
      fecharModal();
      carregarSalas();
    } catch (error) {
      console.error('Erro ao salvar sala:', error);
      showNotification({
        type: 'error',
        title: 'Erro',
        message: 'Erro ao salvar sala'
      });
    }
  };

  const handleExcluir = async (id) => {
    if (window.confirm('Tem certeza que deseja desativar esta sala?')) {
      try {
        await salaService.excluir(id);
        showNotification({
          type: 'success',
          title: 'Sucesso',
          message: 'Sala excluída com sucesso!'
        });
        carregarSalas();
      } catch (error) {
        console.error('Erro ao excluir sala:', error);
        showNotification({
          type: 'error',
          title: 'Erro',
          message: 'Erro ao excluir sala'
        });
      }
    }
  };

  const abrirPaginaImpressaoQRCode = (salaId) => {
    const url = `${window.location.origin}/qr/${salaId}`;
    window.open(url, '_blank');
  };

  const salasFiltradas = (salas || []).filter(sala => 
    (sala.numero || '').toLowerCase().includes(filtro.toLowerCase()) ||
    (sala.nome || '').toLowerCase().includes(filtro.toLowerCase()) ||
    (sala.descricao || '').toLowerCase().includes(filtro.toLowerCase())
  );

  const totalSalas = salas.length;
  const salasAtivas = salas.filter(s => s.ativo).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Carregando salas cadastradas..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 p-5 rounded-2xl shadow-md border border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center">
            <span className="mr-2">🏫</span> Gerenciamento de Salas
          </h1>
        </div>
        
        <button
          onClick={() => abrirModal()}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-md shadow-indigo-500/20 transition flex items-center"
        >
          <span className="mr-1.5 text-base">➕</span> Nova Sala
        </button>
      </div>

      {/* KPI Cards em Gradiente */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white rounded-2xl shadow-lg p-5 border border-indigo-700/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">Total de Salas</p>
              <p className="text-3xl font-black text-white mt-1">{totalSalas}</p>
            </div>
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center text-2xl backdrop-blur-sm">
              🏫
            </div>
          </div>
          <div className="mt-3 text-xs text-indigo-200 font-medium">
            Locais registrados no sistema
          </div>
        </div>

        <div className="bg-gradient-to-r from-emerald-700 to-teal-800 text-white rounded-2xl shadow-lg p-5 border border-emerald-800/40">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">Salas Ativas</p>
              <p className="text-3xl font-black text-white mt-1">{salasAtivas}</p>
            </div>
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center text-2xl backdrop-blur-sm">
              ✅
            </div>
          </div>
          <div className="mt-3 text-xs text-emerald-100 font-medium">
            Disponíveis para abertura via QR Code
          </div>
        </div>

        <div className="bg-gradient-to-r from-slate-800 to-gray-900 text-white rounded-2xl shadow-lg p-5 border border-slate-700/60">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-300">Com QR Code Gerado</p>
              <p className="text-3xl font-black text-white mt-1">{salasAtivas}</p>
            </div>
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center text-2xl backdrop-blur-sm">
              📱
            </div>
          </div>
          <div className="mt-3 text-xs text-slate-300 font-medium">
            Prontos para impressão
          </div>
        </div>
      </div>

      {/* Barra de Busca Dark Slate */}
      <div className="bg-slate-900 p-4 rounded-2xl shadow-md border border-slate-800 flex items-center space-x-3">
        <span className="text-slate-400 text-lg ml-2">🔍</span>
        <input
          type="text"
          placeholder="Buscar sala por número, nome ou descrição..."
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          className="w-full px-3 py-1.5 text-sm font-medium text-white bg-transparent focus:outline-none placeholder-slate-400"
        />
        {filtro && (
          <button
            onClick={() => setFiltro('')}
            className="text-xs text-slate-400 hover:text-white px-2 py-1"
          >
            Limpar
          </button>
        )}
      </div>

      {/* Lista / Tabela de Salas Dark Slate */}
      <div className="bg-slate-900 rounded-2xl shadow-md border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-800">
            <thead className="bg-slate-950/70">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Identificação da Sala
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Descrição / Detalhes
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-center text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Ações do QR Code & Edição
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {salasFiltradas.map((sala) => {
                return (
                  <tr key={sala.id} className="hover:bg-slate-800/60 transition">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="flex items-center space-x-2">
                          {sala.numero && (
                            <span className="font-black text-indigo-400 text-sm">
                              {sala.numero}
                            </span>
                          )}
                          {sala.numero && sala.nome && sala.nome.trim() !== sala.numero.trim() && (
                            <span className="text-slate-500 text-xs font-bold">—</span>
                          )}
                          {sala.nome && sala.nome.trim() !== sala.numero?.trim() && (
                            <span className="font-bold text-white text-sm">
                              {sala.nome}
                            </span>
                          )}
                          {!sala.numero && !sala.nome && (
                            <span className="font-medium text-slate-500 text-sm italic">
                              Sala não identificada
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 max-w-xs">
                      <div className="text-sm text-slate-300 font-medium">
                        {sala.descricao || <span className="text-slate-500 italic">Sem descrição</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`
                        inline-flex px-3 py-1 text-xs font-bold rounded-full
                        ${sala.ativo !== false ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60' : 'bg-red-950/80 text-red-300 border border-red-800/60'}
                      `}>
                        {sala.ativo !== false ? '● Ativa' : '○ Inativa'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center space-x-2">
                        {/* Botão de Ver / Imprimir QR Code */}
                        <button
                          onClick={() => abrirPaginaImpressaoQRCode(sala.id)}
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center shadow-md shadow-indigo-500/20"
                          title="Abrir cartaz para impressão do QR Code desta sala"
                        >
                          <span className="mr-1.5 text-sm">🖨️</span> QR Code
                        </button>

                        <button
                          onClick={() => abrirModal(sala)}
                          className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition"
                          title="Editar sala"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleExcluir(sala.id)}
                          className="p-2 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 rounded-xl text-xs font-bold transition"
                          title="Excluir sala"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {salasFiltradas.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            <div className="text-4xl mb-3">🏫</div>
            <p className="font-bold text-slate-300">
              {filtro ? 'Nenhuma sala encontrada para esta busca' : 'Nenhuma sala cadastrada'}
            </p>
            <p className="text-xs text-slate-500 mt-1">Clique em "Nova Sala" para começar</p>
          </div>
        )}
      </div>

      {/* Modal de Criação/Edição */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity" onClick={fecharModal} />

            <div className="inline-block align-bottom bg-slate-900 rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border border-slate-800">
              <div className="bg-gradient-to-r from-indigo-900 to-slate-900 px-6 py-4 text-white border-b border-indigo-800/40">
                <h3 className="text-lg font-bold">
                  {salaEditando ? '✏️ Editar Sala' : '➕ Nova Sala'}
                </h3>
                <p className="text-xs text-indigo-200 mt-0.5">Informe os dados de localização da sala</p>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1">
                    Número da Sala *
                  </label>
                  <input
                    type="text"
                    name="numero"
                    value={formData.numero}
                    onChange={handleInputChange}
                    placeholder="Ex: 101"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm font-medium text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none placeholder-slate-400"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1">
                    Nome / Identificação *
                  </label>
                  <input
                    type="text"
                    name="nome"
                    value={formData.nome}
                    onChange={handleInputChange}
                    placeholder="Ex: Laboratório de Informática 01, Sala Multiuso"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm font-medium text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none placeholder-slate-400"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 uppercase tracking-wider mb-1">
                    Descrição
                  </label>
                  <textarea
                    name="descricao"
                    value={formData.descricao}
                    onChange={handleInputChange}
                    placeholder="Ex: Bloco A - 2° Andar, próximo à biblioteca"
                    rows={3}
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm font-medium text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none placeholder-slate-400"
                  />
                </div>

                <div className="flex items-center space-x-2 pt-2">
                  <input
                    type="checkbox"
                    id="ativo"
                    name="ativo"
                    checked={formData.ativo}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 bg-slate-800 border-slate-700"
                  />
                  <label htmlFor="ativo" className="text-sm font-bold text-slate-300">
                    Sala ativa para chamados
                  </label>
                </div>

                <div className="pt-4 flex justify-end space-x-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={fecharModal}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-bold transition border border-slate-700"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-md shadow-indigo-500/20 transition"
                  >
                    Salvar Sala
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Salas;