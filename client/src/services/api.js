import { 
  salaFirestoreService, 
  chamadoFirestoreService, 
  userFirestoreService, 
  dashboardFirestoreService 
} from './firestoreService';
import { auth } from './firebase';
import { signOut } from 'firebase/auth';
import { isDemoMode, DEMO_USER, disableDemoMode } from './demoDataService';

// Utilitário de formatação de resposta padrão para compatibilidade com os componentes
const wrapResponse = (data) => ({
  data: {
    success: true,
    data: data,
    ...data
  }
});

// Serviços de autenticação (compatibilidade com AuthContext legado e novo)
export const authService = {
  login: async (email, senha) => {
    return { data: { success: true } };
  },
  refresh: async () => ({ data: { token: 'firebase-token' } }),
  me: async () => {
    if (isDemoMode()) {
      return wrapResponse({ usuario: DEMO_USER });
    }
    const user = auth?.currentUser;
    if (!user) throw new Error('Não autenticado');
    const profile = await userFirestoreService.buscarPorId(user.uid);
    return wrapResponse({ usuario: { uid: user.uid, email: user.email, ...profile } });
  },
  logout: async () => {
    disableDemoMode();
    if (auth?.currentUser) {
      await signOut(auth);
    }
  }
};

// Serviços de usuários
export const userService = {
  list: async () => {
    const usuarios = await userFirestoreService.listar();
    return wrapResponse({ usuarios });
  },
  listar: async () => {
    const usuarios = await userFirestoreService.listar();
    return { data: usuarios };
  },
  create: async (userData) => {
    const usuario = await userFirestoreService.criar(userData);
    return wrapResponse({ usuario });
  },
  criar: async (userData) => {
    const usuario = await userFirestoreService.criar(userData);
    return { data: usuario };
  },
  update: async (id, userData) => {
    const usuario = await userFirestoreService.atualizar(id, userData);
    return wrapResponse({ usuario });
  },
  atualizar: async (id, userData) => {
    const usuario = await userFirestoreService.atualizar(id, userData);
    return { data: usuario };
  },
  toggleActive: async (id, ativoAtual) => {
    return await userFirestoreService.toggleActive(id, ativoAtual);
  },
  excluir: async (id) => {
    return await userFirestoreService.excluir(id);
  },
  buscarPorId: async (id) => {
    const usuario = await userFirestoreService.buscarPorId(id);
    return { data: usuario };
  }
};

// Serviços de salas
export const salaService = {
  list: async () => {
    const salas = await salaFirestoreService.listar();
    return wrapResponse({ salas });
  },
  listar: async () => {
    const salas = await salaFirestoreService.listar();
    return { data: salas };
  },
  create: async (salaData) => {
    const sala = await salaFirestoreService.criar(salaData);
    return wrapResponse({ sala });
  },
  criar: async (salaData) => {
    const sala = await salaFirestoreService.criar(salaData);
    return { data: sala };
  },
  update: async (id, salaData) => {
    const sala = await salaFirestoreService.atualizar(id, salaData);
    return wrapResponse({ sala });
  },
  atualizar: async (id, salaData) => {
    const sala = await salaFirestoreService.atualizar(id, salaData);
    return { data: sala };
  },
  delete: async (id) => {
    return await salaFirestoreService.excluir(id);
  },
  excluir: async (id) => {
    return await salaFirestoreService.excluir(id);
  },
  toggleActive: async (id, ativoAtual) => {
    return await salaFirestoreService.toggleActive(id, ativoAtual);
  },
  buscarPorId: async (id) => {
    const sala = await salaFirestoreService.buscarPorId(id);
    return { data: sala };
  },
  // Rota pública de busca por número ou ID
  buscarSalaPorNumero: async (numero) => {
    let sala = await salaFirestoreService.buscarPorNumero(numero);
    if (!sala) {
      sala = await salaFirestoreService.buscarPorId(numero);
    }
    return {
      data: {
        success: !!sala,
        data: sala
      }
    };
  }
};

// Serviços de chamados
export const chamadoService = {
  list: async (params = {}) => {
    const chamados = await chamadoFirestoreService.listar(params);
    return {
      data: {
        success: true,
        data: {
          chamados,
          pagination: {
            total: chamados.length,
            page: 1,
            limit: params.limit || 500
          }
        }
      }
    };
  },
  create: async (chamadoData) => {
    const chamado = await chamadoFirestoreService.criarPublico(chamadoData);
    return wrapResponse({ chamado });
  },
  update: async (id, chamadoData) => {
    const chamado = await chamadoFirestoreService.atualizar(id, chamadoData);
    return wrapResponse({ chamado });
  },
  assume: async (id, tecnicoNomeParam) => {
    const currentUser = isDemoMode() ? DEMO_USER : auth?.currentUser;
    const tecnicoNome = tecnicoNomeParam || currentUser?.nome || currentUser?.displayName || currentUser?.email || 'Técnico';
    const chamado = await chamadoFirestoreService.assumir(id, currentUser?.uid, tecnicoNome);
    return wrapResponse({ chamado });
  },
  finish: async (id, categoriaResolucao, solucao) => {
    const chamado = await chamadoFirestoreService.finalizar(id, categoriaResolucao, solucao);
    return wrapResponse({ chamado });
  },
  addObservation: async (id, observacao) => {
    const currentUser = isDemoMode() ? DEMO_USER : auth?.currentUser;
    const autorNome = currentUser?.nome || currentUser?.displayName || currentUser?.email || 'Técnico';
    const resultado = await chamadoFirestoreService.adicionarObservacao(id, observacao, autorNome);
    return wrapResponse(resultado);
  },
  createPublic: async (salaId, descricao) => {
    const sala = await salaFirestoreService.buscarPorId(salaId);
    const chamado = await chamadoFirestoreService.criarPublico({
      salaId,
      salaNumero: sala?.numero || '',
      salaNome: sala?.nome || '',
      solicitante: 'Solicitante Público',
      titulo: 'Chamado via QR Code',
      descricao
    });
    return wrapResponse({ chamado });
  },
  criarChamadoPublico: async (chamadoData) => {
    let salaNumero = chamadoData.salaNumero;
    let salaNome = chamadoData.salaNome;
    
    if (!salaNumero && chamadoData.salaId) {
      const sala = await salaFirestoreService.buscarPorId(chamadoData.salaId);
      if (sala) {
        salaNumero = sala.numero;
        salaNome = sala.nome;
      }
    }

    const chamado = await chamadoFirestoreService.criarPublico({
      ...chamadoData,
      salaNumero,
      salaNome
    });
    return wrapResponse({ chamado });
  }
};

// Serviços de dashboard
export const dashboardService = {
  getOverview: async (params = {}) => {
    const overview = await dashboardFirestoreService.getOverview(params);
    return { data: overview };
  },
  getRankingSalas: async (periodo = 'semana') => {
    const ranking = await dashboardFirestoreService.getRankingSalas(periodo);
    return { data: ranking };
  },
  getRelatorioRecorrencia: async (dias = 7, limite = 10, extra = {}) => {
    const recorrencia = await dashboardFirestoreService.getRelatorioRecorrencia(dias, limite, extra);
    return { data: recorrencia };
  },
  getPerformanceTecnicos: async (periodo = 'semana') => {
    const performance = await dashboardFirestoreService.getPerformanceTecnicos(periodo);
    return { data: performance };
  },
  getEstatisticasTempo: async (periodo = 'semana') => {
    const estatisticas = await dashboardFirestoreService.getEstatisticasTempo(periodo);
    return { data: estatisticas };
  },
  getAlertas: async () => {
    const alertas = await dashboardFirestoreService.getAlertas();
    return { data: alertas };
  },
  getRelatorioExportavel: async (params = {}) => {
    const chamados = await dashboardFirestoreService.getRelatorioExportavel(params);
    return { data: chamados };
  },
  gerarRelatorio: async (filtros = {}) => {
    const chamados = await dashboardFirestoreService.getRelatorioExportavel(filtros);
    return { data: chamados };
  }
};

// Utilitários de API
export const apiUtils = {
  getErrorMessage: (error) => {
    if (error?.message) return error.message;
    return 'Erro inesperado na operação.';
  },
  isNetworkError: (error) => error?.code === 'unavailable',
  isServerError: () => false,
  isClientError: (error) => error?.code === 'permission-denied'
};

const api = {
  get: async () => ({ data: {} }),
  post: async () => ({ data: {} }),
  put: async () => ({ data: {} }),
  patch: async () => ({ data: {} }),
  delete: async () => ({ data: {} }),
  defaults: {
    headers: {
      common: {}
    }
  }
};

export default api;
