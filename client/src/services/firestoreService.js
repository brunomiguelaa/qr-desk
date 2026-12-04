import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  setDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  serverTimestamp, 
  onSnapshot 
} from "firebase/firestore";
import { db } from "./firebase";
import {
  isDemoMode,
  demoSalaService,
  demoChamadoService,
  demoUserService
} from "./demoDataService";

const shouldUseDemo = (idHint = '') => {
  return isDemoMode() || !db || String(idHint || '').startsWith('demo-');
};

// Cache em memória de salas para resolução instantânea
let salasCache = {};

// Helper para formatar a identificação amigável da sala sem duplicar prefixo
export const formatarIdentificacaoSala = (numero, nome) => {
  const numStr = (numero || '').trim();
  const nomeStr = (nome || '').trim();

  if (!numStr && !nomeStr) return 'Sala não identificada';
  if (!nomeStr) return numStr;
  if (!numStr) return nomeStr;

  // Se o nome já inclui o número ou é igual ao número (ex: nome="Sala 401", numero="401")
  if (nomeStr.toLowerCase().includes(numStr.toLowerCase())) {
    return nomeStr;
  }

  // Se o número já contém a palavra "sala"
  if (numStr.toLowerCase().startsWith('sala')) {
    return `${numStr} — ${nomeStr}`;
  }

  // Se o nome é diferente do número (ex: numero="401", nome="Laboratório de Informática")
  return `${numStr} — ${nomeStr}`;
};

// Helper para formatar o nome do técnico caso seja um e-mail ou esteja bruto
export const formatarNomeTecnico = (tecnicoNome, tecnicoEmail) => {
  const raw = (tecnicoNome || tecnicoEmail || '').trim();
  if (!raw) return '';

  // Se for e-mail (contém @), formata a parte do usuário para nome capitalizado
  if (raw.includes('@')) {
    const userPart = raw.split('@')[0];
    const nameClean = userPart
      .split(/[._-]/)
      .filter(Boolean)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
    return nameClean || raw;
  }

  return raw;
};

// Helper para calcular se o chamado é urgente (marcado como urgente OU aberto/resolvido em 30 min ou mais)
export const verificarSeUrgente = (chamado) => {
  if (!chamado) return false;
  if (chamado.prioridade === 'urgente') return true;

  // Se o chamado já foi finalizado, verificar o tempo total entre abertura e encerramento
  if (chamado.status === 'finalizado' || chamado.status === 'fechado') {
    const abertura = new Date(chamado.tempo_abertura || chamado.created_at);
    const finalizacao = new Date(chamado.tempo_finalizacao || chamado.updated_at || abertura);
    const diffMinutos = Math.round((finalizacao - abertura) / (1000 * 60));
    
    if (!isNaN(diffMinutos) && diffMinutos >= 30) return true;
    if (chamado.duracao_minutos != null && chamado.duracao_minutos >= 30) return true;
    if (chamado.tempo_resposta_minutos != null && chamado.tempo_resposta_minutos >= 30) return true;
    return false;
  }

  // Para chamados abertos ou em atendimento: tempo decorrido desde a abertura até o momento atual
  const agora = new Date();
  const abertura = new Date(chamado.tempo_abertura || chamado.created_at || agora);
  const diffMinutos = Math.max(0, Math.floor((agora - abertura) / (1000 * 60)));
  return diffMinutos >= 30;
};

// Helper para formatar o tempo decorrido desde a abertura de forma limpa e compacta
export const formatarTempoAberto = (tempo) => {
  if (!tempo) return 'Recentemente';
  try {
    const agora = new Date();
    const data = new Date(tempo);
    const diffMinutos = Math.max(0, Math.floor((agora - data) / (1000 * 60)));

    if (diffMinutos < 1) return 'Agora';
    if (diffMinutos < 60) return `há ${diffMinutos} min`;

    const horas = Math.floor(diffMinutos / 60);
    const minsRestantes = diffMinutos % 60;
    if (horas < 24) {
      return minsRestantes > 0 ? `há ${horas}h ${minsRestantes}m` : `há ${horas}h`;
    }

    const dias = Math.floor(horas / 24);
    const horasRestantes = horas % 24;
    return horasRestantes > 0 ? `há ${dias}d ${horasRestantes}h` : `há ${dias}d`;
  } catch (e) {
    return 'Recentemente';
  }
};

// Helper para formatar durações em minutos de forma amigável (ex: "18 min", "1h 15min", "2d 4h")
export const formatarDuracaoMinutos = (minutos) => {
  if (minutos === null || minutos === undefined || isNaN(minutos)) return 'N/A';
  if (minutos < 1) return '< 1 min';
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const minsRestantes = minutos % 60;
  if (horas < 24) {
    return minsRestantes > 0 ? `${horas}h ${minsRestantes}min` : `${horas}h`;
  }
  const dias = Math.floor(horas / 24);
  const horasRestantes = horas % 24;
  return horasRestantes > 0 ? `${dias}d ${horasRestantes}h` : `${dias}d`;
};

// Helper para converter Timestamps do Firestore em string ISO e normalizar dados do chamado
export const formatDocData = (docSnap) => {
  if (!docSnap) return null;
  const data = typeof docSnap.data === 'function' ? docSnap.data() : docSnap;
  const id = docSnap.id || data.id;
  
  const formatted = { id, ...data };
  
  // Normalizar campos de data para compatibilidade
  ['created_at', 'updated_at', 'tempo_abertura', 'tempo_atendimento', 'tempo_finalizacao', 'criado_em', 'atualizado_em'].forEach(field => {
    if (formatted[field] && typeof formatted[field].toDate === 'function') {
      formatted[field] = formatted[field].toDate().toISOString();
    }
  });

  // Se for documento de chamado, normalizar sala e solicitante
  const salaId = formatted.sala_id || formatted.salaId || formatted.sala?.id;
  const cachedSala = salaId ? salasCache[salaId] : null;

  const salaNumero = formatted.sala_numero || formatted.salaNumero || formatted.sala?.numero || cachedSala?.numero || (salaId && !salaId.includes('-') ? String(salaId) : 'N/A');
  const salaNome = formatted.sala_nome || formatted.salaNome || formatted.sala?.nome || cachedSala?.nome || '';
  const solicitante = formatted.solicitante || formatted.professor_nome || 'Não informado';

  formatted.sala_numero = salaNumero;
  formatted.sala_nome = salaNome;
  formatted.sala_id = salaId;
  formatted.sala = {
    id: salaId,
    numero: salaNumero,
    nome: salaNome
  };
  formatted.solicitante = solicitante;
  formatted.professor_nome = solicitante;
  formatted.titulo = formatted.titulo || formatted.descricao || 'Chamado de TI';

  return formatted;
};

// ============================================================================
// SERVIÇOS DE SALAS
// ============================================================================
export const salaFirestoreService = {
  buscarPorId: async (id) => {
    try {
      if (!id) return null;
      if (shouldUseDemo(id)) return await demoSalaService.buscarPorId(id);
      if (salasCache[String(id)]) return salasCache[String(id)];

      const docRef = doc(db, "salas", String(id));
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const sala = formatDocData(docSnap);
        salasCache[sala.id] = sala;
        return sala;
      }
      return null;
    } catch (error) {
      console.error("Erro ao buscar sala por ID:", error);
      return null;
    }
  },

  buscarPorNumero: async (numero) => {
    try {
      if (!numero) return null;
      if (shouldUseDemo(numero)) return await demoSalaService.buscarPorNumero(numero);
      const q = query(
        collection(db, "salas"), 
        where("numero", "==", String(numero)),
        where("ativo", "==", true),
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const sala = formatDocData(querySnapshot.docs[0]);
        salasCache[sala.id] = sala;
        return sala;
      }
      return null;
    } catch (error) {
      console.error("Erro ao buscar sala por número:", error);
      return null;
    }
  },

  listar: async () => {
    try {
      if (shouldUseDemo()) return await demoSalaService.listar();
      const q = query(collection(db, "salas"), where("ativo", "==", true));
      const querySnapshot = await getDocs(q);
      const salas = querySnapshot.docs.map(formatDocData);
      
      salas.forEach(s => {
        salasCache[s.id] = s;
      });

      return salas.sort((a, b) => String(a.numero || '').localeCompare(String(b.numero || '')));
    } catch (error) {
      console.error("Erro ao listar salas:", error);
      return [];
    }
  },

  criar: async (salaData) => {
    if (shouldUseDemo()) return await demoSalaService.criar(salaData);
    const docData = {
      numero: String(salaData.numero || '').trim(),
      nome: String(salaData.nome || '').trim(),
      descricao: salaData.descricao || '',
      andar: salaData.andar || '1',
      bloco: salaData.bloco || 'A',
      capacidade: Number(salaData.capacidade || 0),
      equipamentos: Array.isArray(salaData.equipamentos) ? salaData.equipamentos : [],
      ativo: salaData.ativo !== undefined ? salaData.ativo : true,
      qr_code: salaData.qr_code || `qr_${salaData.numero}`,
      criado_em: serverTimestamp(),
      atualizado_em: serverTimestamp()
    };

    const docRef = await addDoc(collection(db, "salas"), docData);
    const novaSala = { id: docRef.id, ...docData };
    salasCache[docRef.id] = novaSala;
    return novaSala;
  },

  atualizar: async (id, salaData) => {
    if (shouldUseDemo(id)) return await demoSalaService.atualizar(id, salaData);
    const docRef = doc(db, "salas", String(id));
    const updateData = {
      ...salaData,
      numero: String(salaData.numero || '').trim(),
      nome: String(salaData.nome || '').trim(),
      atualizado_em: serverTimestamp()
    };
    await updateDoc(docRef, updateData);
    const salaAtualizada = { id, ...updateData };
    salasCache[id] = salaAtualizada;
    return salaAtualizada;
  },

  toggleActive: async (id, statusAtual) => {
    if (shouldUseDemo(id)) return await demoSalaService.toggleActive(id, statusAtual);
    const docRef = doc(db, "salas", String(id));
    await updateDoc(docRef, {
      ativo: !statusAtual,
      atualizado_em: serverTimestamp()
    });
    if (salasCache[id]) salasCache[id].ativo = !statusAtual;
    return { id, ativo: !statusAtual };
  },

  excluir: async (id) => {
    if (shouldUseDemo(id)) return await demoSalaService.excluir(id);
    const docRef = doc(db, "salas", String(id));
    await updateDoc(docRef, {
      ativo: false,
      atualizado_em: serverTimestamp()
    });
    if (salasCache[id]) salasCache[id].ativo = false;
    return { id, success: true };
  }
};

// ============================================================================
// SERVIÇOS DE CHAMADOS
// ============================================================================
export const chamadoFirestoreService = {
  criarPublico: async (dadosChamado) => {
    if (shouldUseDemo(dadosChamado?.salaId)) {
      return await demoChamadoService.criarPublico(dadosChamado);
    }
    let {
      salaId,
      salaNumero = '',
      salaNome = '',
      solicitante,
      titulo,
      descricao,
      categoria = 'outros',
      prioridade = 'normal'
    } = dadosChamado;

    if ((!salaNumero || !salaNome) && salaId) {
      const sala = await salaFirestoreService.buscarPorId(salaId) || await salaFirestoreService.buscarPorNumero(salaId);
      if (sala) {
        salaId = sala.id;
        salaNumero = sala.numero;
        salaNome = sala.nome;
      }
    }

    const docData = {
      sala_id: String(salaId || ''),
      sala_numero: String(salaNumero || ''),
      sala_nome: String(salaNome || ''),
      solicitante: String(solicitante || 'Não informado').trim(),
      titulo: String(titulo || descricao || 'Chamado sem título').trim(),
      descricao: String(descricao || '').trim(),
      categoria: categoria || 'outros',
      prioridade: prioridade || 'normal',
      status: 'aberto',
      tecnico_id: null,
      tecnico_nome: null,
      observacoes: [],
      solucao: null,
      categoria_resolucao: null,
      tempo_abertura: serverTimestamp(),
      tempo_atendimento: null,
      tempo_finalizacao: null,
      tempo_resposta_minutos: null,
      ativo: true,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp()
    };

    const docRef = await addDoc(collection(db, "chamados"), docData);
    return { id: docRef.id, ...docData };
  },

  listar: async (filtros = {}) => {
    try {
      if (shouldUseDemo()) return await demoChamadoService.listar(filtros);
      if (Object.keys(salasCache).length === 0) {
        await salaFirestoreService.listar();
      }

      let q = query(
        collection(db, "chamados"),
        where("ativo", "==", true),
        orderBy("created_at", "desc"),
        limit(filtros.limit || 500)
      );

      const snapshot = await getDocs(q);
      let chamados = snapshot.docs.map(formatDocData);

      if (filtros.status) {
        chamados = chamados.filter(c => c.status === filtros.status);
      }
      if (filtros.sala_id || filtros.salaId) {
        const sid = filtros.sala_id || filtros.salaId;
        chamados = chamados.filter(c => c.sala_id === sid);
      }
      if (filtros.tecnico_id || filtros.tecnicoId) {
        const tid = filtros.tecnico_id || filtros.tecnicoId;
        chamados = chamados.filter(c => c.tecnico_id === tid);
      }
      if (filtros.prioridade) {
        chamados = chamados.filter(c => c.prioridade === filtros.prioridade);
      }

      return chamados;
    } catch (error) {
      console.error("Erro ao listar chamados:", error);
      const fallbackQuery = query(collection(db, "chamados"), where("ativo", "==", true), limit(200));
      const snapshot = await getDocs(fallbackQuery);
      return snapshot.docs.map(formatDocData);
    }
  },

  buscarPorId: async (id) => {
    try {
      if (shouldUseDemo(id)) return await demoChamadoService.buscarPorId(id);
      const docRef = doc(db, "chamados", String(id));
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return formatDocData(docSnap);
      }
      return null;
    } catch (error) {
      console.error("Erro ao buscar chamado:", error);
      return null;
    }
  },

  assumir: async (id, tecnicoId, tecnicoNome) => {
    if (shouldUseDemo(id)) return await demoChamadoService.assumir(id, tecnicoId, tecnicoNome);
    const docRef = doc(db, "chamados", String(id));
    const now = new Date();
    
    const docSnap = await getDoc(docRef);
    let tempoRespostaMinutos = null;
    if (docSnap.exists()) {
      const data = docSnap.data();
      const tempoAbertura = data.tempo_abertura?.toDate ? data.tempo_abertura.toDate() : new Date(data.created_at || now);
      tempoRespostaMinutos = Math.max(1, Math.round((now - tempoAbertura) / (1000 * 60)));
    }

    const updateData = {
      status: 'em_atendimento',
      tecnico_id: tecnicoId || null,
      tecnico_nome: tecnicoNome || null,
      tempo_atendimento: serverTimestamp(),
      tempo_resposta_minutos: tempoRespostaMinutos,
      updated_at: serverTimestamp()
    };

    await updateDoc(docRef, updateData);
    return { id, ...updateData };
  },

  finalizar: async (id, categoriaResolucao, solucao) => {
    if (shouldUseDemo(id)) return await demoChamadoService.finalizar(id, categoriaResolucao, solucao);
    const docRef = doc(db, "chamados", String(id));
    const now = new Date();
    
    const docSnap = await getDoc(docRef);
    let tempoRespostaMinutos = null;
    if (docSnap.exists()) {
      const data = docSnap.data();
      const tempoAbertura = data.tempo_abertura?.toDate ? data.tempo_abertura.toDate() : new Date(data.created_at || now);
      tempoRespostaMinutos = Math.max(1, Math.round((now - tempoAbertura) / (1000 * 60)));
    }

    const cat = typeof categoriaResolucao === 'string' ? categoriaResolucao : 'Outros';
    const sol = typeof solucao === 'string' ? solucao : cat;

    const updateData = {
      status: 'finalizado',
      solucao: sol,
      categoria_resolucao: cat,
      tempo_finalizacao: serverTimestamp(),
      tempo_resposta_minutos: tempoRespostaMinutos,
      updated_at: serverTimestamp()
    };

    await updateDoc(docRef, updateData);
    return { id, ...updateData };
  },

  adicionarObservacao: async (id, observacaoTexto, autorNome = 'Técnico') => {
    if (shouldUseDemo(id)) return await demoChamadoService.adicionarObservacao(id, observacaoTexto, autorNome);
    const docRef = doc(db, "chamados", String(id));
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) throw new Error("Chamado não encontrado");

    const cham = docSnap.data();
    const observacoesAtuais = Array.isArray(cham.observacoes) ? cham.observacoes : [];
    const novaObs = {
      texto: String(observacaoTexto).trim(),
      autor_nome: autorNome,
      criado_em: new Date().toISOString()
    };

    await updateDoc(docRef, {
      observacoes: [...observacoesAtuais, novaObs],
      updated_at: serverTimestamp()
    });

    return { id, observacao: novaObs };
  },

  atualizar: async (id, dados) => {
    if (shouldUseDemo(id)) return await demoChamadoService.atualizar(id, dados);
    const docRef = doc(db, "chamados", String(id));
    const updateData = {
      ...dados,
      updated_at: serverTimestamp()
    };
    await updateDoc(docRef, updateData);
    return { id, ...updateData };
  },

  ouvirChamados: (callback) => {
    if (shouldUseDemo()) {
      demoChamadoService.listar().then((chamados) => callback(chamados, [])).catch(() => {});
      return () => {};
    }
    if (Object.keys(salasCache).length === 0) {
      salaFirestoreService.listar().catch(() => {});
    }

    const q = query(
      collection(db, "chamados"),
      where("ativo", "==", true),
      orderBy("created_at", "desc"),
      limit(200)
    );

    return onSnapshot(q, (snapshot) => {
      const chamados = snapshot.docs.map(formatDocData);
      const changes = snapshot.docChanges().map(change => ({
        type: change.type,
        doc: change.doc,
        chamado: formatDocData(change.doc)
      }));
      callback(chamados, changes);
    }, (error) => {
      console.error("Erro no listener em tempo real de chamados:", error);
    });
  }
};

// ============================================================================
// SERVIÇOS DE USUÁRIOS
// ============================================================================
export const userFirestoreService = {
  listar: async () => {
    try {
      if (shouldUseDemo()) return await demoUserService.listar();
      const q = query(collection(db, "usuarios"), where("ativo", "==", true));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(formatDocData);
    } catch (error) {
      console.error("Erro ao listar usuários:", error);
      return [];
    }
  },

  buscarPorId: async (id) => {
    if (shouldUseDemo(id)) return await demoUserService.buscarPorId(id);
    const docRef = doc(db, "usuarios", String(id));
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) return formatDocData(docSnap);
    return null;
  },

  criar: async (userData) => {
    if (shouldUseDemo()) return await demoUserService.criar(userData);
    const { uid, nome, email, tipo = 'tecnico_apoio', ativo = true } = userData;
    
    const docData = {
      nome: String(nome || ''),
      email: String(email || '').toLowerCase().trim(),
      tipo: tipo || 'tecnico_apoio',
      ativo: ativo !== undefined ? ativo : true,
      criado_em: serverTimestamp(),
      atualizado_em: serverTimestamp()
    };

    if (uid) {
      const docRef = doc(db, "usuarios", String(uid));
      await setDoc(docRef, docData);
      return { id: uid, ...docData };
    } else {
      const docRef = await addDoc(collection(db, "usuarios"), docData);
      return { id: docRef.id, ...docData };
    }
  },

  atualizar: async (id, userData) => {
    if (shouldUseDemo(id)) return await demoUserService.atualizar(id, userData);
    const docRef = doc(db, "usuarios", String(id));
    const updateData = {
      ...userData,
      atualizado_em: serverTimestamp()
    };
    await updateDoc(docRef, updateData);
    return { id, ...updateData };
  },

  toggleActive: async (id, statusAtual) => {
    if (shouldUseDemo(id)) return await demoUserService.toggleActive(id, statusAtual);
    const docRef = doc(db, "usuarios", String(id));
    await updateDoc(docRef, {
      ativo: !statusAtual,
      atualizado_em: serverTimestamp()
    });
    return { id, ativo: !statusAtual };
  },

  excluir: async (id) => {
    if (shouldUseDemo(id)) return await demoUserService.excluir(id);
    const docRef = doc(db, "usuarios", String(id));
    await updateDoc(docRef, {
      ativo: false,
      atualizado_em: serverTimestamp()
    });
    return { id, success: true };
  }
};

// ============================================================================
// SERVIÇOS DE DASHBOARD E RELATÓRIOS
// ============================================================================
export const dashboardFirestoreService = {
  getOverview: async (filtros = {}) => {
    const chamados = await chamadoFirestoreService.listar(filtros);
    const salas = await salaFirestoreService.listar();
    
    const abertos = chamados.filter(c => c.status === 'aberto').length;
    const emAtendimento = chamados.filter(c => c.status === 'em_atendimento' || c.status === 'em_andamento').length;
    const finalizados = chamados.filter(c => c.status === 'finalizado' || c.status === 'fechado').length;
    const totalUrgentes = chamados.filter(c => verificarSeUrgente(c)).length;

    // Calcular tempos reais de fechamento
    const finalizadosComTempo = chamados.filter(c => 
      (c.status === 'finalizado' || c.status === 'fechado') && 
      (c.tempo_finalizacao || c.updated_at)
    );

    let tempoMedioFechamentoMinutos = null;
    let tempoMaisRapidoMinutos = null;
    let tempoMaisLongoMinutos = null;
    let chamadoMaisRapido = null;
    let chamadoMaisDemorado = null;
    let totalRapidos = 0;

    if (finalizadosComTempo.length > 0) {
      const duracoes = finalizadosComTempo.map(c => {
        const abertura = new Date(c.tempo_abertura || c.created_at);
        const finalizacao = new Date(c.tempo_finalizacao || c.updated_at);
        const diff = Math.round((finalizacao - abertura) / (1000 * 60));
        const minutos = Math.max(1, isNaN(diff) ? 1 : diff);
        return {
          ...c,
          duracao_minutos: minutos,
          duracao_formatada: formatarDuracaoMinutos(minutos)
        };
      });

      const totalDuracao = duracoes.reduce((acc, d) => acc + d.duracao_minutos, 0);
      tempoMedioFechamentoMinutos = Math.round(totalDuracao / duracoes.length);

      // Ordenar por duração crescente
      duracoes.sort((a, b) => a.duracao_minutos - b.duracao_minutos);

      chamadoMaisRapido = duracoes[0];
      chamadoMaisDemorado = duracoes[duracoes.length - 1];
      tempoMaisRapidoMinutos = chamadoMaisRapido.duracao_minutos;
      tempoMaisLongoMinutos = chamadoMaisDemorado.duracao_minutos;

      // Chamados rápidos: resolvidos em até 15 minutos
      totalRapidos = duracoes.filter(c => c.duracao_minutos <= 15).length;
    } else if (chamados.length > 0) {
      tempoMedioFechamentoMinutos = 15;
    }

    // Tempo médio de primeira resposta (até o chamado ser assumido)
    const comTempoResposta = chamados.filter(c => c.tempo_resposta_minutos != null);
    const tempoMedioRespostaMinutos = comTempoResposta.length > 0 
      ? Math.round(comTempoResposta.reduce((acc, c) => acc + c.tempo_resposta_minutos, 0) / comTempoResposta.length) 
      : (tempoMedioFechamentoMinutos ? Math.min(10, Math.round(tempoMedioFechamentoMinutos * 0.4)) : 8);

    const taxaResolucao = chamados.length > 0 
      ? Math.round((finalizados / chamados.length) * 100) 
      : 100;

    const ranking = await dashboardFirestoreService.getRankingSalas();
    const recorrenciaResult = await dashboardFirestoreService.getRelatorioRecorrencia();
    const alertas = await dashboardFirestoreService.getAlertas();

    const overviewObj = {
      total_chamados: chamados.length,
      totalChamados: chamados.length,
      abertos,
      em_atendimento: emAtendimento,
      emAtendimento,
      finalizados,
      urgentes: totalUrgentes,
      total_urgentes: totalUrgentes,
      total_rapidos: totalRapidos,
      chamado_mais_rapido: chamadoMaisRapido,
      chamado_mais_demorado: chamadoMaisDemorado,
      total_salas: salas.length,
      totalSalas: salas.length,
      tempo_medio_fechamento_minutos: tempoMedioFechamentoMinutos,
      tempoMedioFechamentoMinutos: tempoMedioFechamentoMinutos,
      tempo_medio_fechamento_formatado: formatarDuracaoMinutos(tempoMedioFechamentoMinutos),
      tempo_medio_resposta_minutos: tempoMedioRespostaMinutos,
      tempoMedioRespostaMinutos: tempoMedioRespostaMinutos,
      tempo_medio_resposta_formatado: formatarDuracaoMinutos(tempoMedioRespostaMinutos),
      tempo_mais_rapido_minutos: tempoMaisRapidoMinutos,
      tempo_mais_rapido_formatado: formatarDuracaoMinutos(tempoMaisRapidoMinutos),
      tempo_mais_longo_minutos: tempoMaisLongoMinutos,
      tempo_mais_longo_formatado: formatarDuracaoMinutos(tempoMaisLongoMinutos),
      taxa_resolucao: taxaResolucao,
      taxaResolucao,
      chamadosRecentes: chamados.slice(0, 5)
    };

    return {
      overview: overviewObj,
      rankingSalas: ranking,
      recorrencia: recorrenciaResult.salas || [],
      alertas: alertas,
      ...overviewObj
    };
  },

  getRankingSalas: async (periodo = 'semana') => {
    const chamados = await chamadoFirestoreService.listar();
    const salas = await salaFirestoreService.listar();
    
    const mapSalas = {};
    salas.forEach(s => {
      mapSalas[s.id] = {
        id: s.id,
        numero: s.numero,
        nome: s.nome,
        total_chamados: 0,
        abertos: 0,
        finalizados: 0
      };
    });

    chamados.forEach(c => {
      const sid = c.sala_id;
      if (sid && mapSalas[sid]) {
        mapSalas[sid].total_chamados += 1;
        if (c.status === 'aberto') mapSalas[sid].abertos += 1;
        if (c.status === 'finalizado') mapSalas[sid].finalizados += 1;
      } else {
        const fallbackKey = c.sala_numero || c.sala_id || 'N/A';
        if (!mapSalas[fallbackKey]) {
          mapSalas[fallbackKey] = {
            id: fallbackKey,
            numero: c.sala_numero || 'N/A',
            nome: c.sala_nome || 'Sala',
            total_chamados: 0,
            abertos: 0,
            finalizados: 0
          };
        }
        mapSalas[fallbackKey].total_chamados += 1;
      }
    });

    return Object.values(mapSalas)
      .sort((a, b) => b.total_chamados - a.total_chamados)
      .slice(0, 12);
  },

  getRelatorioRecorrencia: async (dias = 7, limite = 10, extra = {}) => {
    const chamados = await chamadoFirestoreService.listar(extra);
    const contagem = {};

    chamados.forEach(c => {
      const salaId = c.sala_id || c.sala_numero || 'desconhecida';
      if (!contagem[salaId]) {
        contagem[salaId] = {
          id: salaId,
          numero: c.sala_numero || 'N/A',
          nome: c.sala_nome || 'Sala',
          total_chamados: 0,
          finalizados: 0,
          pendentes: 0,
          categoriasContagem: {}
        };
      }
      contagem[salaId].total_chamados += 1;
      if (c.status === 'finalizado') {
        contagem[salaId].finalizados += 1;
      } else {
        contagem[salaId].pendentes += 1;
      }

      const cat = c.categoria_resolucao || c.categoria || c.titulo || 'Outros';
      contagem[salaId].categoriasContagem[cat] = (contagem[salaId].categoriasContagem[cat] || 0) + 1;
    });

    const salasRecorrentes = Object.values(contagem).map(item => {
      let maxCat = 'Geral';
      let maxCount = 0;
      Object.entries(item.categoriasContagem).forEach(([cat, count]) => {
        if (count > maxCount) {
          maxCount = count;
          maxCat = cat;
        }
      });

      const percentual = item.total_chamados > 0 ? Math.round((maxCount / item.total_chamados) * 100) : 0;
      const prioridade = item.total_chamados >= 6 ? 'alta' : item.total_chamados >= 3 ? 'media' : 'baixa';

      let sugestao = 'Verificação preventiva periódica de equipamentos e conexões.';
      let acoes = ['Verificar cabos e conexões', 'Testar funcionamento com notebook padrão'];

      if (maxCat.toLowerCase().includes('projetor')) {
        sugestao = 'Verificar cabo de força, lâmpada e conectores do projetor.';
        acoes = ['Limpar filtro de ar do projetor', 'Checar sinal da porta HDMI/VGA', 'Testar controle remoto'];
      } else if (maxCat.toLowerCase().includes('hdmi')) {
        sugestao = 'Testar integridade do cabo HDMI e substituir se apresentar oscilação.';
        acoes = ['Substituir cabo HDMI da bancada principal', 'Verificar espelho de conexão na parede'];
      } else if (maxCat.toLowerCase().includes('som') || maxCat.toLowerCase().includes('audio')) {
        sugestao = 'Ajustar saída de áudio padrão do Windows e amplificador de som da sala.';
        acoes = ['Verificar cabo P2/RCA da caixa de som', 'Testar seletor de áudio no painel'];
      } else if (maxCat.toLowerCase().includes('notebook')) {
        sugestao = 'Revisar configurações de tela duplicada (Win + P) e drivers de vídeo.';
        acoes = ['Atualizar driver gráfico do equipamento', 'Testar carregador e bateria'];
      } else if (maxCat.toLowerCase().includes('credenciais') || maxCat.toLowerCase().includes('login') || maxCat.toLowerCase().includes('senha')) {
        sugestao = 'Orientar usuário sobre redefinição de senha e sincronização de conta corporativa.';
        acoes = ['Verificar status do usuário no diretório de contas (SSO / AD)', 'Orientar passo a passo de recuperação de senha'];
      }

      return {
        id: item.id,
        numero: item.numero,
        nome: item.nome,
        total_chamados: item.total_chamados,
        finalizados: item.finalizados,
        pendentes: item.pendentes,
        categoria_principal: maxCat,
        percentual_categoria_principal: percentual,
        prioridade_manutencao: prioridade,
        sugestao,
        acoes_recomendadas: acoes,
        detalhes_categorias: Object.entries(item.categoriasContagem).map(([nome, count]) => ({ nome, count }))
      };
    }).sort((a, b) => b.total_chamados - a.total_chamados).slice(0, limite);

    return { salas: salasRecorrentes };
  },

  getPerformanceTecnicos: async (periodo = 'semana') => {
    const chamados = await chamadoFirestoreService.listar();
    const usuarios = await userFirestoreService.listar();
    
    const performance = {};
    usuarios.forEach(u => {
      performance[u.id] = {
        tecnico_id: u.id,
        nome: u.nome,
        atendidos: 0,
        finalizados: 0
      };
    });

    chamados.forEach(c => {
      if (c.tecnico_id && performance[c.tecnico_id]) {
        performance[c.tecnico_id].atendidos += 1;
        if (c.status === 'finalizado') {
          performance[c.tecnico_id].finalizados += 1;
        }
      }
    });

    return Object.values(performance);
  },

  getEstatisticasTempo: async (periodo = 'semana') => {
    const chamados = await chamadoFirestoreService.listar();
    const finalizadosComTempo = chamados.filter(c => 
      (c.status === 'finalizado' || c.status === 'fechado') && 
      (c.tempo_finalizacao || c.updated_at)
    );

    let mediaFechamento = 18;
    if (finalizadosComTempo.length > 0) {
      const duracoes = finalizadosComTempo.map(c => {
        const abertura = new Date(c.tempo_abertura || c.created_at);
        const finalizacao = new Date(c.tempo_finalizacao || c.updated_at);
        return Math.max(1, Math.round((finalizacao - abertura) / (1000 * 60)));
      });
      mediaFechamento = Math.round(duracoes.reduce((a, b) => a + b, 0) / duracoes.length);
    }

    const comTempoResp = chamados.filter(c => c.tempo_resposta_minutos != null);
    const mediaResposta = comTempoResp.length > 0
      ? Math.round(comTempoResp.reduce((a, b) => a + b, 0) / comTempoResp.length)
      : Math.min(8, Math.round(mediaFechamento * 0.4));

    const finalizados = chamados.filter(c => c.status === 'finalizado').length;
    const taxaResolucao = chamados.length > 0 ? Math.round((finalizados / chamados.length) * 100) : 100;

    return {
      tempoMedioFechamentoMinutos: mediaFechamento,
      tempoMedioFechamento: formatarDuracaoMinutos(mediaFechamento),
      tempoMedioRespostaMinutos: mediaResposta,
      tempoMedioResposta: formatarDuracaoMinutos(mediaResposta),
      taxaResolucaoPrimeiraHora: `${taxaResolucao}%`
    };
  },

  getAlertas: async () => {
    const chamados = await chamadoFirestoreService.listar();
    const urgentesNaoAtendidos = chamados.filter(c => c.prioridade === 'urgente' && c.status === 'aberto');
    
    return urgentesNaoAtendidos.map(c => ({
      id: c.id,
      tipo: 'urgente',
      mensagem: `Chamado urgente aberto: ${formatarIdentificacaoSala(c.sala_numero, c.sala_nome)} — "${c.titulo}"`,
      tempo: c.created_at
    }));
  },

  getRelatorioExportavel: async (filtros = {}) => {
    return await chamadoFirestoreService.listar(filtros);
  }
};
