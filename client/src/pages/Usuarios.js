import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { NotificationContext } from '../contexts/NotificationContext';
import { userService } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const Usuarios = () => {
  const { user } = useContext(AuthContext);
  const { showNotification } = useContext(NotificationContext);

  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState(null);
  const [filtro, setFiltro] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    tipo: 'tecnico_apoio',
    ativo: true
  });

  useEffect(() => {
    carregarUsuarios();
  }, []);

  const carregarUsuarios = async () => {
    try {
      setLoading(true);
      const response = await userService.listar();
      setUsuarios(response.data || []);
    } catch (error) {
      console.error('Erro ao carregar usuários:', error);
      showNotification({
        type: 'error',
        title: 'Erro',
        message: 'Erro ao carregar lista de usuários'
      });
    } finally {
      setLoading(false);
    }
  };

  const abrirModal = (u = null) => {
    if (u) {
      setUsuarioEditando(u);
      setFormData({
        nome: u.nome || '',
        email: u.email || '',
        tipo: u.tipo || 'tecnico_apoio',
        ativo: u.ativo !== undefined ? u.ativo : true
      });
    } else {
      setUsuarioEditando(null);
      setFormData({
        nome: '',
        email: '',
        tipo: 'tecnico_apoio',
        ativo: true
      });
    }
    setModalAberto(true);
  };

  const fecharModal = () => {
    setModalAberto(false);
    setUsuarioEditando(null);
    setFormData({
      nome: '',
      email: '',
      tipo: 'tecnico_apoio',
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
    
    if (!formData.nome.trim() || !formData.email.trim()) {
      showNotification({
        type: 'error',
        title: 'Campos Obrigatórios',
        message: 'Por favor, preencha o nome e o e-mail.'
      });
      return;
    }

    try {
      if (usuarioEditando) {
        await userService.atualizar(usuarioEditando.id, formData);
        showNotification({
          type: 'success',
          title: 'Sucesso',
          message: 'Usuário atualizado com sucesso!'
        });
      } else {
        await userService.criar(formData);
        showNotification({
          type: 'success',
          title: 'Sucesso',
          message: 'Usuário criado com sucesso!'
        });
      }
      
      fecharModal();
      carregarUsuarios();
    } catch (error) {
      console.error('Erro ao salvar usuário:', error);
      showNotification({
        type: 'error',
        title: 'Erro',
        message: 'Erro ao salvar dados do usuário'
      });
    }
  };

  const handleToggleAtivo = async (u) => {
    try {
      await userService.toggleActive(u.id, u.ativo);
      showNotification({
        type: 'success',
        title: 'Sucesso',
        message: `Usuário ${u.ativo ? 'desativado' : 'ativado'} com sucesso!`
      });
      carregarUsuarios();
    } catch (error) {
      console.error('Erro ao alterar status:', error);
      showNotification({
        type: 'error',
        title: 'Erro',
        message: 'Erro ao alterar status do usuário'
      });
    }
  };

  const handleExcluir = async (id) => {
    if (window.confirm('Tem certeza que deseja desativar este usuário?')) {
      try {
        await userService.excluir(id);
        showNotification({
          type: 'success',
          title: 'Sucesso',
          message: 'Usuário excluído com sucesso!'
        });
        carregarUsuarios();
      } catch (error) {
        console.error('Erro ao excluir:', error);
        showNotification({
          type: 'error',
          title: 'Erro',
          message: 'Erro ao excluir usuário'
        });
      }
    }
  };

  const usuariosFiltrados = (usuarios || []).filter(u => {
    const matchBusca = (u.nome || '').toLowerCase().includes(filtro.toLowerCase()) ||
                       (u.email || '').toLowerCase().includes(filtro.toLowerCase());
    const matchTipo = filtroTipo ? u.tipo === filtroTipo : true;
    return matchBusca && matchTipo;
  });

  const totalUsuarios = usuarios.length;
  const totalAdmins = usuarios.filter(u => u.tipo === 'admin_geral').length;
  const totalTecnicos = usuarios.filter(u => u.tipo !== 'admin_geral').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Carregando usuários do sistema..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 p-5 rounded-2xl shadow-md border border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center">
            <span className="mr-2">👥</span> Gestão de Usuários e Equipe
          </h1>
        </div>
      </div>

      {/* KPI Cards em Gradiente */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white rounded-2xl shadow-lg p-5 border border-indigo-700/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">Total de Usuários</p>
              <p className="text-3xl font-black text-white mt-1">{totalUsuarios}</p>
            </div>
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center text-2xl backdrop-blur-sm">
              👥
            </div>
          </div>
          <div className="mt-3 text-xs text-indigo-200 font-medium">
            Contas de acesso cadastradas
          </div>
        </div>

        <div className="bg-gradient-to-r from-violet-800 to-indigo-900 text-white rounded-2xl shadow-lg p-5 border border-violet-600/40">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-violet-200">Administradores</p>
              <p className="text-3xl font-black text-white mt-1">{totalAdmins}</p>
            </div>
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center text-2xl backdrop-blur-sm">
              👑
            </div>
          </div>
          <div className="mt-3 text-xs text-violet-200 font-medium">
            Acesso total ao sistema e relatórios
          </div>
        </div>

        <div className="bg-gradient-to-r from-emerald-700 to-teal-800 text-white rounded-2xl shadow-lg p-5 border border-emerald-800/40">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">Técnicos de Apoio</p>
              <p className="text-3xl font-black text-white mt-1">{totalTecnicos}</p>
            </div>
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center text-2xl backdrop-blur-sm">
              🛠️
            </div>
          </div>
          <div className="mt-3 text-xs text-emerald-100 font-medium">
            Atendimento direto aos chamados
          </div>
        </div>
      </div>

      {/* Barra de Busca e Filtros Dark Slate */}
      <div className="bg-slate-900 p-4 rounded-2xl shadow-md border border-slate-800 flex flex-col sm:flex-row items-center gap-3">
        <div className="flex-1 flex items-center space-x-2 w-full">
          <span className="text-slate-400 text-lg ml-2">🔍</span>
          <input
            type="text"
            placeholder="Buscar por nome ou e-mail..."
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            className="w-full px-2 py-1 text-sm font-medium text-white bg-transparent focus:outline-none placeholder-slate-500"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="w-full sm:w-auto px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs font-bold text-white focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Todos os Níveis</option>
            <option value="admin_geral">Administradores</option>
            <option value="tecnico_apoio">Técnicos de TI</option>
          </select>
        </div>
      </div>

      {/* Tabela de Usuários Dark Slate */}
      <div className="bg-slate-900 rounded-2xl shadow-md border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-800">
            <thead className="bg-slate-950/70">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Usuário
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Nível de Acesso
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-center text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {usuariosFiltrados.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/60 transition">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800/60 font-black flex items-center justify-center text-sm">
                        {(u.nome || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-extrabold text-white text-sm">{u.nome}</p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`
                      inline-flex px-3 py-1 text-xs font-bold rounded-full
                      ${u.tipo === 'admin_geral' ? 'bg-violet-950/80 text-violet-300 border border-violet-800/60' : 'bg-indigo-950/80 text-indigo-300 border border-indigo-800/60'}
                    `}>
                      {u.tipo === 'admin_geral' ? '👑 Administrador' : '🛠️ Técnico de TI'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleToggleAtivo(u)}
                      className={`
                        inline-flex px-3 py-1 text-xs font-bold rounded-full transition cursor-pointer
                        ${u.ativo !== false ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 hover:bg-emerald-900/60' : 'bg-rose-950/80 text-rose-300 border border-rose-800/60 hover:bg-rose-900/60'}
                      `}
                    >
                      {u.ativo !== false ? '● Ativo' : '○ Inativo'}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex items-center justify-center space-x-2">
                      <button
                        onClick={() => abrirModal(u)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition"
                        title="Editar usuário"
                      >
                        ✏️ Editar
                      </button>
                      <button
                        onClick={() => handleExcluir(u.id)}
                        className="p-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 rounded-xl text-xs font-bold transition"
                        title="Desativar"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {usuariosFiltrados.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            <div className="text-4xl mb-3">👥</div>
            <p className="font-bold text-slate-300">Nenhum usuário encontrado</p>
            <p className="text-xs text-slate-500 mt-1">Verifique os termos da busca ou adicione um novo usuário</p>
          </div>
        )}
      </div>

      {/* Modal de Criação / Edição */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity" onClick={fecharModal} />

            <div className="inline-block align-bottom bg-slate-900 rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border border-slate-800">
              <div className="bg-gradient-to-r from-indigo-900 to-slate-900 px-6 py-4 text-white border-b border-indigo-800/40">
                <h3 className="text-lg font-bold">
                  {usuarioEditando ? '✏️ Editar Usuário' : '➕ Novo Usuário'}
                </h3>
                <p className="text-xs text-indigo-200 mt-0.5">Cadastre o perfil de acesso do colaborador</p>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    name="nome"
                    value={formData.nome}
                    onChange={handleInputChange}
                    placeholder="Ex: João da Silva"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm font-medium text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none placeholder-slate-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    E-mail Corporativo *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="nome.sobrenome@qrdesk.app"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm font-medium text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none placeholder-slate-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Nível de Acesso *
                  </label>
                  <select
                    name="tipo"
                    value={formData.tipo}
                    onChange={handleInputChange}
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm font-medium text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="tecnico_apoio">🛠️ Técnico de Apoio / TI</option>
                    <option value="admin_geral">👑 Administrador Geral</option>
                  </select>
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
                    Conta de acesso ativa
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
                    Salvar Usuário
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

export default Usuarios;