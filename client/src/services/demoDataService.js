// ============================================================================
// QRDesk — Serviço de Dados Fictícios para Modo Demo (Portfólio Interativo)
// ============================================================================

const DEMO_MODE_KEY = 'qrdesk_demo_mode';
const DEMO_SALAS_KEY = 'qrdesk_demo_salas_v1';
const DEMO_USUARIOS_KEY = 'qrdesk_demo_usuarios_v2';
const DEMO_CHAMADOS_KEY = 'qrdesk_demo_chamados_v1';

export const DEMO_USER = {
  id: 'demo-admin-01',
  uid: 'demo-admin-01',
  nome: 'Administrador Demo',
  email: 'admin@admin',
  tipo: 'admin_geral',
  ativo: true
};

const minutesAgoISO = (mins) => new Date(Date.now() - mins * 60 * 1000).toISOString();
const hoursAgoISO = (hours) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

const createInitialSalas = () => [
  {
    id: 'demo-101',
    numero: '101',
    nome: 'Laboratório de Informática 01',
    descricao: 'Bloco A — 1º Andar • 30 estações de trabalho',
    andar: '1',
    bloco: 'A',
    capacidade: 30,
    ativo: true,
    qr_code: 'qr_101'
  },
  {
    id: 'demo-102',
    numero: '102',
    nome: 'Laboratório de Informática 02',
    descricao: 'Bloco A — 1º Andar • 25 estações de trabalho',
    andar: '1',
    bloco: 'A',
    capacidade: 25,
    ativo: true,
    qr_code: 'qr_102'
  },
  {
    id: 'demo-201',
    numero: '201',
    nome: 'Auditório Principal',
    descricao: 'Bloco A — 2º Andar • Projeção 4K e sistema de áudio',
    andar: '2',
    bloco: 'A',
    capacidade: 120,
    ativo: true,
    qr_code: 'qr_201'
  },
  {
    id: 'demo-202',
    numero: '202',
    nome: 'Sala de Reuniões 01',
    descricao: 'Bloco A — 2º Andar • TV 65" e videoconferência',
    andar: '2',
    bloco: 'A',
    capacidade: 14,
    ativo: true,
    qr_code: 'qr_202'
  },
  {
    id: 'demo-301',
    numero: '301',
    nome: 'Biblioteca Central',
    descricao: 'Bloco B — 3º Andar • Estações de pesquisa e Wi-Fi dedicado',
    andar: '3',
    bloco: 'B',
    capacidade: 60,
    ativo: true,
    qr_code: 'qr_301'
  },
  {
    id: 'demo-305',
    numero: '305',
    nome: 'Sala Multiuso 01',
    descricao: 'Bloco B — 3º Andar • Espaço colaborativo e projetor interativo',
    andar: '3',
    bloco: 'B',
    capacidade: 35,
    ativo: true,
    qr_code: 'qr_305'
  }
];

const createInitialUsuarios = () => [
  { ...DEMO_USER },
  {
    id: 'demo-tech-01',
    uid: 'demo-tech-01',
    nome: 'Lucas Ferreira',
    email: 'lucas.ferreira@qrdesk.app',
    tipo: 'tecnico_apoio',
    ativo: true
  },
  {
    id: 'demo-tech-02',
    uid: 'demo-tech-02',
    nome: 'Mariana Costa',
    email: 'mariana.costa@qrdesk.app',
    tipo: 'tecnico_apoio',
    ativo: true
  },
  {
    id: 'demo-tech-03',
    uid: 'demo-tech-03',
    nome: 'Rafael Souza',
    email: 'rafael.souza@qrdesk.app',
    tipo: 'tecnico_apoio',
    ativo: true
  }
];

const createInitialChamados = () => [
  {
    id: 'DEM-1001',
    sala_id: 'demo-201',
    sala_numero: '201',
    sala_nome: 'Auditório Principal',
    solicitante: 'Fernanda Oliveira',
    titulo: 'Projetor sem sinal HDMI antes da palestra',
    descricao: 'O projetor liga normalmente, mas não reconhece o sinal do notebook conectado na bancada principal.',
    categoria: 'hardware',
    prioridade: 'urgente',
    status: 'aberto',
    tecnico_id: null,
    tecnico_nome: null,
    observacoes: [],
    solucao: null,
    categoria_resolucao: null,
    tempo_abertura: minutesAgoISO(38),
    tempo_atendimento: null,
    tempo_finalizacao: null,
    tempo_resposta_minutos: null,
    ativo: true,
    created_at: minutesAgoISO(38),
    updated_at: minutesAgoISO(38)
  },
  {
    id: 'DEM-1002',
    sala_id: 'demo-101',
    sala_numero: '101',
    sala_nome: 'Laboratório de Informática 01',
    solicitante: 'Ricardo Mendes',
    titulo: 'Estação 14 sem acesso à rede cabeada',
    descricao: 'O computador da bancada 14 exibe ícone de rede desconectada mesmo após reinicialização.',
    categoria: 'rede',
    prioridade: 'normal',
    status: 'aberto',
    tecnico_id: null,
    tecnico_nome: null,
    observacoes: [],
    solucao: null,
    categoria_resolucao: null,
    tempo_abertura: minutesAgoISO(12),
    tempo_atendimento: null,
    tempo_finalizacao: null,
    tempo_resposta_minutos: null,
    ativo: true,
    created_at: minutesAgoISO(12),
    updated_at: minutesAgoISO(12)
  },
  {
    id: 'DEM-1003',
    sala_id: 'demo-202',
    sala_numero: '202',
    sala_nome: 'Sala de Reuniões 01',
    solicitante: 'Camila Duarte',
    titulo: 'Microfone da barra de videoconferência mudo',
    descricao: 'Os participantes remotos não conseguem ouvir o áudio da sala durante a reunião.',
    categoria: 'audio',
    prioridade: 'normal',
    status: 'em_atendimento',
    tecnico_id: 'demo-tech-01',
    tecnico_nome: 'Lucas Ferreira',
    observacoes: [],
    solucao: null,
    categoria_resolucao: null,
    tempo_abertura: minutesAgoISO(19),
    tempo_atendimento: minutesAgoISO(14),
    tempo_finalizacao: null,
    tempo_resposta_minutos: 5,
    ativo: true,
    created_at: minutesAgoISO(19),
    updated_at: minutesAgoISO(14)
  },
  {
    id: 'DEM-1004',
    sala_id: 'demo-305',
    sala_numero: '305',
    sala_nome: 'Sala Multiuso 01',
    solicitante: 'Bruno Alencar',
    titulo: 'Notebook de empréstimo sem sincronizar login',
    descricao: 'Solicitante não consegue autenticar no equipamento portátil retirado para apresentação.',
    categoria: 'credenciais',
    prioridade: 'normal',
    status: 'em_atendimento',
    tecnico_id: 'demo-admin-01',
    tecnico_nome: 'Administrador Demo',
    observacoes: [],
    solucao: null,
    categoria_resolucao: null,
    tempo_abertura: minutesAgoISO(9),
    tempo_atendimento: minutesAgoISO(6),
    tempo_finalizacao: null,
    tempo_resposta_minutos: 3,
    ativo: true,
    created_at: minutesAgoISO(9),
    updated_at: minutesAgoISO(6)
  },
  {
    id: 'DEM-1005',
    sala_id: 'demo-101',
    sala_numero: '101',
    sala_nome: 'Laboratório de Informática 01',
    solicitante: 'Patrícia Gomes',
    titulo: 'Cabo HDMI com mau contato na bancada',
    descricao: 'Imagem piscando intermitentemente na tela principal.',
    categoria: 'hardware',
    prioridade: 'normal',
    status: 'finalizado',
    tecnico_id: 'demo-tech-01',
    tecnico_nome: 'Lucas Ferreira',
    observacoes: [],
    solucao: 'Substituído cabo HDMI de 3m e validada projeção em 1080p.',
    categoria_resolucao: 'Cabo HDMI',
    tempo_abertura: hoursAgoISO(3),
    tempo_atendimento: hoursAgoISO(2.92),
    tempo_finalizacao: hoursAgoISO(2.85),
    tempo_resposta_minutos: 9,
    ativo: true,
    created_at: hoursAgoISO(3),
    updated_at: hoursAgoISO(2.85)
  },
  {
    id: 'DEM-1006',
    sala_id: 'demo-101',
    sala_numero: '101',
    sala_nome: 'Laboratório de Informática 01',
    solicitante: 'Eduardo Lima',
    titulo: 'Projetor sem imagem ao conectar adaptador USB-C',
    descricao: 'Tela azul exibindo "Sem sinal" na entrada HDMI 1.',
    categoria: 'hardware',
    prioridade: 'normal',
    status: 'finalizado',
    tecnico_id: 'demo-tech-02',
    tecnico_nome: 'Mariana Costa',
    observacoes: [],
    solucao: 'Cabo HDMI',
    categoria_resolucao: 'Cabo HDMI',
    tempo_abertura: hoursAgoISO(26),
    tempo_atendimento: hoursAgoISO(25.9),
    tempo_finalizacao: hoursAgoISO(25.8),
    tempo_resposta_minutos: 12,
    ativo: true,
    created_at: hoursAgoISO(26),
    updated_at: hoursAgoISO(25.8)
  },
  {
    id: 'DEM-1007',
    sala_id: 'demo-101',
    sala_numero: '101',
    sala_nome: 'Laboratório de Informática 01',
    solicitante: 'Juliana Rocha',
    titulo: 'Oscilação de vídeo no projetor do laboratório',
    descricao: 'Tela perde sinal ao mover o notebook sobre a mesa.',
    categoria: 'hardware',
    prioridade: 'normal',
    status: 'finalizado',
    tecnico_id: 'demo-tech-01',
    tecnico_nome: 'Lucas Ferreira',
    observacoes: [],
    solucao: 'Cabo HDMI',
    categoria_resolucao: 'Cabo HDMI',
    tempo_abertura: hoursAgoISO(50),
    tempo_atendimento: hoursAgoISO(49.9),
    tempo_finalizacao: hoursAgoISO(49.85),
    tempo_resposta_minutos: 9,
    ativo: true,
    created_at: hoursAgoISO(50),
    updated_at: hoursAgoISO(49.85)
  },
  {
    id: 'DEM-1008',
    sala_id: 'demo-201',
    sala_numero: '201',
    sala_nome: 'Auditório Principal',
    solicitante: 'Marcos Teixeira',
    titulo: 'Caixa de som esquerda com ruído baixo',
    descricao: 'Som saindo apenas no canal direito ao reproduzir vídeo.',
    categoria: 'audio',
    prioridade: 'normal',
    status: 'finalizado',
    tecnico_id: 'demo-tech-02',
    tecnico_nome: 'Mariana Costa',
    observacoes: [],
    solucao: 'Saída de Som',
    categoria_resolucao: 'Saída de Som',
    tempo_abertura: hoursAgoISO(18),
    tempo_atendimento: hoursAgoISO(17.92),
    tempo_finalizacao: hoursAgoISO(17.85),
    tempo_resposta_minutos: 8,
    ativo: true,
    created_at: hoursAgoISO(18),
    updated_at: hoursAgoISO(17.85)
  },
  {
    id: 'DEM-1009',
    sala_id: 'demo-201',
    sala_numero: '201',
    sala_nome: 'Auditório Principal',
    solicitante: 'Aline Castro',
    titulo: 'Projetor não responde ao controle remoto',
    descricao: 'Tentativa de ligar o equipamento pelo controle sem sucesso.',
    categoria: 'hardware',
    prioridade: 'urgente',
    status: 'finalizado',
    tecnico_id: 'demo-tech-03',
    tecnico_nome: 'Rafael Souza',
    observacoes: [],
    solucao: 'Projetor não liga',
    categoria_resolucao: 'Projetor não liga',
    tempo_abertura: hoursAgoISO(72),
    tempo_atendimento: hoursAgoISO(71.8),
    tempo_finalizacao: hoursAgoISO(71.3),
    tempo_resposta_minutos: 42,
    ativo: true,
    created_at: hoursAgoISO(72),
    updated_at: hoursAgoISO(71.3)
  },
  {
    id: 'DEM-1010',
    sala_id: 'demo-301',
    sala_numero: '301',
    sala_nome: 'Biblioteca Central',
    solicitante: 'Renata Pires',
    titulo: 'Senha bloqueada no terminal de consulta',
    descricao: 'Colaboradora precisou de redefinição de acesso ao catálogo.',
    categoria: 'credenciais',
    prioridade: 'normal',
    status: 'finalizado',
    tecnico_id: 'demo-tech-02',
    tecnico_nome: 'Mariana Costa',
    observacoes: [],
    solucao: 'Credenciais de Colaborador',
    categoria_resolucao: 'Credenciais de Colaborador',
    tempo_abertura: hoursAgoISO(10),
    tempo_atendimento: hoursAgoISO(9.97),
    tempo_finalizacao: hoursAgoISO(9.93),
    tempo_resposta_minutos: 4,
    ativo: true,
    created_at: hoursAgoISO(10),
    updated_at: hoursAgoISO(9.93)
  }
];

const readStore = (key, factory) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    // ignore storage errors
  }
  const initial = factory();
  try {
    localStorage.setItem(key, JSON.stringify(initial));
  } catch (e) {
    // ignore
  }
  return initial;
};

const writeStore = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    // ignore
  }
};

const broadcastChange = (type, data) => {
  try {
    if (typeof window !== 'undefined' && window.BroadcastChannel) {
      const ch = new BroadcastChannel('chamados_sync_channel');
      ch.postMessage({ type, data });
      ch.close();
    }
  } catch (e) {
    // ignore
  }
};

export const isDemoMode = () => {
  try {
    return sessionStorage.getItem(DEMO_MODE_KEY) === 'true' || localStorage.getItem(DEMO_MODE_KEY) === 'true';
  } catch (e) {
    return false;
  }
};

export const enableDemoMode = () => {
  try {
    sessionStorage.setItem(DEMO_MODE_KEY, 'true');
    localStorage.setItem(DEMO_MODE_KEY, 'true');
  } catch (e) {
    // ignore
  }
  // Garante dados iniciais populados
  readStore(DEMO_SALAS_KEY, createInitialSalas);
  readStore(DEMO_USUARIOS_KEY, createInitialUsuarios);
  readStore(DEMO_CHAMADOS_KEY, createInitialChamados);
};

export const disableDemoMode = () => {
  try {
    sessionStorage.removeItem(DEMO_MODE_KEY);
    localStorage.removeItem(DEMO_MODE_KEY);
  } catch (e) {
    // ignore
  }
};

export const resetDemoData = () => {
  writeStore(DEMO_SALAS_KEY, createInitialSalas());
  writeStore(DEMO_USUARIOS_KEY, createInitialUsuarios());
  writeStore(DEMO_CHAMADOS_KEY, createInitialChamados());
};

// ============================================================================
// SERVIÇOS DEMO
// ============================================================================
export const demoSalaService = {
  listar: async () => {
    const salas = readStore(DEMO_SALAS_KEY, createInitialSalas);
    return salas
      .filter((s) => s.ativo !== false)
      .sort((a, b) => String(a.numero || '').localeCompare(String(b.numero || '')));
  },
  buscarPorId: async (id) => {
    const salas = readStore(DEMO_SALAS_KEY, createInitialSalas);
    return salas.find((s) => s.id === String(id) || s.numero === String(id)) || null;
  },
  buscarPorNumero: async (numero) => {
    const salas = readStore(DEMO_SALAS_KEY, createInitialSalas);
    return salas.find((s) => s.numero === String(numero) && s.ativo !== false) || null;
  },
  criar: async (salaData) => {
    const salas = readStore(DEMO_SALAS_KEY, createInitialSalas);
    const nova = {
      id: `demo-${Date.now()}`,
      numero: String(salaData.numero || '').trim(),
      nome: String(salaData.nome || '').trim(),
      descricao: salaData.descricao || '',
      andar: salaData.andar || '1',
      bloco: salaData.bloco || 'A',
      capacidade: Number(salaData.capacidade || 0),
      ativo: salaData.ativo !== undefined ? salaData.ativo : true,
      qr_code: `qr_${salaData.numero}`
    };
    salas.push(nova);
    writeStore(DEMO_SALAS_KEY, salas);
    return nova;
  },
  atualizar: async (id, salaData) => {
    const salas = readStore(DEMO_SALAS_KEY, createInitialSalas);
    const idx = salas.findIndex((s) => s.id === String(id));
    if (idx !== -1) {
      salas[idx] = { ...salas[idx], ...salaData, id: salas[idx].id };
      writeStore(DEMO_SALAS_KEY, salas);
      return salas[idx];
    }
    return { id, ...salaData };
  },
  toggleActive: async (id, statusAtual) => {
    const salas = readStore(DEMO_SALAS_KEY, createInitialSalas);
    const idx = salas.findIndex((s) => s.id === String(id));
    if (idx !== -1) {
      salas[idx].ativo = !statusAtual;
      writeStore(DEMO_SALAS_KEY, salas);
    }
    return { id, ativo: !statusAtual };
  },
  excluir: async (id) => {
    const salas = readStore(DEMO_SALAS_KEY, createInitialSalas);
    const idx = salas.findIndex((s) => s.id === String(id));
    if (idx !== -1) {
      salas[idx].ativo = false;
      writeStore(DEMO_SALAS_KEY, salas);
    }
    return { id, success: true };
  }
};

export const demoChamadoService = {
  listar: async (filtros = {}) => {
    let chamados = readStore(DEMO_CHAMADOS_KEY, createInitialChamados).filter((c) => c.ativo !== false);
    if (filtros.status) chamados = chamados.filter((c) => c.status === filtros.status);
    if (filtros.sala_id || filtros.salaId) {
      const sid = filtros.sala_id || filtros.salaId;
      chamados = chamados.filter((c) => c.sala_id === sid);
    }
    if (filtros.tecnico_id || filtros.tecnicoId) {
      const tid = filtros.tecnico_id || filtros.tecnicoId;
      chamados = chamados.filter((c) => c.tecnico_id === tid);
    }
    if (filtros.prioridade) chamados = chamados.filter((c) => c.prioridade === filtros.prioridade);
    return chamados.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },
  buscarPorId: async (id) => {
    const chamados = readStore(DEMO_CHAMADOS_KEY, createInitialChamados);
    return chamados.find((c) => c.id === String(id)) || null;
  },
  criarPublico: async (dadosChamado) => {
    const chamados = readStore(DEMO_CHAMADOS_KEY, createInitialChamados);
    const nowISO = new Date().toISOString();
    let { salaId, salaNumero = '', salaNome = '' } = dadosChamado;
    if ((!salaNumero || !salaNome) && salaId) {
      const sala = await demoSalaService.buscarPorId(salaId);
      if (sala) {
        salaId = sala.id;
        salaNumero = sala.numero;
        salaNome = sala.nome;
      }
    }
    const novo = {
      id: `DEM-${Math.floor(1100 + Math.random() * 8900)}`,
      sala_id: String(salaId || 'demo-101'),
      sala_numero: String(salaNumero || '101'),
      sala_nome: String(salaNome || 'Laboratório de Informática 01'),
      solicitante: String(dadosChamado.solicitante || 'Solicitante Demo').trim(),
      titulo: String(dadosChamado.titulo || dadosChamado.descricao || 'Chamado via QR Code').trim(),
      descricao: String(dadosChamado.descricao || '').trim(),
      categoria: dadosChamado.categoria || 'outros',
      prioridade: dadosChamado.prioridade || 'normal',
      status: 'aberto',
      tecnico_id: null,
      tecnico_nome: null,
      observacoes: [],
      solucao: null,
      categoria_resolucao: null,
      tempo_abertura: nowISO,
      tempo_atendimento: null,
      tempo_finalizacao: null,
      tempo_resposta_minutos: null,
      ativo: true,
      created_at: nowISO,
      updated_at: nowISO
    };
    chamados.unshift(novo);
    writeStore(DEMO_CHAMADOS_KEY, chamados);
    broadcastChange('novoChamado', novo);
    return novo;
  },
  assumir: async (id, tecnicoId, tecnicoNome) => {
    const chamados = readStore(DEMO_CHAMADOS_KEY, createInitialChamados);
    const idx = chamados.findIndex((c) => c.id === String(id));
    const now = new Date();
    if (idx !== -1) {
      const abertura = new Date(chamados[idx].tempo_abertura || chamados[idx].created_at || now);
      const diffMin = Math.max(1, Math.round((now - abertura) / (1000 * 60)));
      chamados[idx] = {
        ...chamados[idx],
        status: 'em_atendimento',
        tecnico_id: tecnicoId || DEMO_USER.uid,
        tecnico_nome: tecnicoNome || DEMO_USER.nome,
        tempo_atendimento: now.toISOString(),
        tempo_resposta_minutos: diffMin,
        updated_at: now.toISOString()
      };
      writeStore(DEMO_CHAMADOS_KEY, chamados);
      broadcastChange('chamadoAtualizado', chamados[idx]);
      return chamados[idx];
    }
    return { id };
  },
  finalizar: async (id, categoriaResolucao, solucao) => {
    const chamados = readStore(DEMO_CHAMADOS_KEY, createInitialChamados);
    const idx = chamados.findIndex((c) => c.id === String(id));
    const now = new Date();
    if (idx !== -1) {
      const abertura = new Date(chamados[idx].tempo_abertura || chamados[idx].created_at || now);
      const diffMin = Math.max(1, Math.round((now - abertura) / (1000 * 60)));
      const cat = typeof categoriaResolucao === 'string' ? categoriaResolucao : 'Outros';
      const sol = typeof solucao === 'string' ? solucao : cat;
      chamados[idx] = {
        ...chamados[idx],
        status: 'finalizado',
        categoria_resolucao: cat,
        solucao: sol,
        tempo_finalizacao: now.toISOString(),
        tempo_resposta_minutos: diffMin,
        updated_at: now.toISOString()
      };
      writeStore(DEMO_CHAMADOS_KEY, chamados);
      broadcastChange('chamadoAtualizado', chamados[idx]);
      return chamados[idx];
    }
    return { id };
  },
  adicionarObservacao: async (id, observacaoTexto, autorNome = 'Administrador Demo') => {
    const chamados = readStore(DEMO_CHAMADOS_KEY, createInitialChamados);
    const idx = chamados.findIndex((c) => c.id === String(id));
    const novaObs = {
      texto: String(observacaoTexto).trim(),
      autor_nome: autorNome,
      criado_em: new Date().toISOString()
    };
    if (idx !== -1) {
      const obs = Array.isArray(chamados[idx].observacoes) ? chamados[idx].observacoes : [];
      chamados[idx].observacoes = [...obs, novaObs];
      chamados[idx].updated_at = new Date().toISOString();
      writeStore(DEMO_CHAMADOS_KEY, chamados);
    }
    return { id, observacao: novaObs };
  },
  atualizar: async (id, dados) => {
    const chamados = readStore(DEMO_CHAMADOS_KEY, createInitialChamados);
    const idx = chamados.findIndex((c) => c.id === String(id));
    if (idx !== -1) {
      chamados[idx] = { ...chamados[idx], ...dados, updated_at: new Date().toISOString() };
      writeStore(DEMO_CHAMADOS_KEY, chamados);
      broadcastChange('chamadoAtualizado', chamados[idx]);
      return chamados[idx];
    }
    return { id, ...dados };
  }
};

export const demoUserService = {
  listar: async () => {
    return readStore(DEMO_USUARIOS_KEY, createInitialUsuarios);
  },
  buscarPorId: async (id) => {
    const usuarios = readStore(DEMO_USUARIOS_KEY, createInitialUsuarios);
    return usuarios.find((u) => u.id === String(id) || u.uid === String(id)) || null;
  },
  criar: async (userData) => {
    const usuarios = readStore(DEMO_USUARIOS_KEY, createInitialUsuarios);
    const novo = {
      id: `demo-user-${Date.now()}`,
      uid: `demo-user-${Date.now()}`,
      nome: String(userData.nome || ''),
      email: String(userData.email || '').toLowerCase().trim(),
      tipo: userData.tipo || 'tecnico_apoio',
      ativo: userData.ativo !== undefined ? userData.ativo : true
    };
    usuarios.push(novo);
    writeStore(DEMO_USUARIOS_KEY, usuarios);
    return novo;
  },
  atualizar: async (id, userData) => {
    const usuarios = readStore(DEMO_USUARIOS_KEY, createInitialUsuarios);
    const idx = usuarios.findIndex((u) => u.id === String(id));
    if (idx !== -1) {
      usuarios[idx] = { ...usuarios[idx], ...userData, id: usuarios[idx].id };
      writeStore(DEMO_USUARIOS_KEY, usuarios);
      return usuarios[idx];
    }
    return { id, ...userData };
  },
  toggleActive: async (id, statusAtual) => {
    const usuarios = readStore(DEMO_USUARIOS_KEY, createInitialUsuarios);
    const idx = usuarios.findIndex((u) => u.id === String(id));
    if (idx !== -1) {
      usuarios[idx].ativo = !statusAtual;
      writeStore(DEMO_USUARIOS_KEY, usuarios);
    }
    return { id, ativo: !statusAtual };
  },
  excluir: async (id) => {
    const usuarios = readStore(DEMO_USUARIOS_KEY, createInitialUsuarios);
    const idx = usuarios.findIndex((u) => u.id === String(id));
    if (idx !== -1) {
      usuarios[idx].ativo = false;
      writeStore(DEMO_USUARIOS_KEY, usuarios);
    }
    return { id, success: true };
  }
};
