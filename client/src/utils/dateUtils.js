/**
 * Utilitários para formatação de datas com timezone de Brasília
 */

// Configurar timezone para Brasília
const TIMEZONE_BRASILIA = 'America/Sao_Paulo';

/**
 * Obter data atual no timezone de Brasília
 * @returns {Date} Data atual em Brasília
 */
export const getDataAtualBrasilia = () => {
  return new Date(new Date().toLocaleString("en-US", {timeZone: TIMEZONE_BRASILIA}));
};

/**
 * Converter data para timezone de Brasília
 * @param {Date|string} data - Data para converter
 * @returns {Date} Data convertida para Brasília
 */
export const converterParaBrasilia = (data) => {
  if (!data) return null;
  const dataObj = new Date(data);
  return new Date(dataObj.toLocaleString("en-US", {timeZone: TIMEZONE_BRASILIA}));
};

/**
 * Formatar data para string no formato brasileiro
 * @param {Date|string} data - Data para formatar
 * @returns {string} Data formatada (dd/MM/yyyy HH:mm)
 */
export const formatarDataBrasil = (data) => {
  if (!data) return '-';
  
  try {
    const dataObj = new Date(data);
    return dataObj.toLocaleString('pt-BR', {
      timeZone: TIMEZONE_BRASILIA,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    console.error('Erro ao formatar data:', error);
    return 'Data inválida';
  }
};

/**
 * Formatar data apenas com dia/mês/ano
 * @param {Date|string} data - Data para formatar
 * @returns {string} Data formatada (dd/MM/yyyy)
 */
export const formatarDataSemHora = (data) => {
  if (!data) return '-';
  
  try {
    const dataObj = new Date(data);
    return dataObj.toLocaleDateString('pt-BR', {
      timeZone: TIMEZONE_BRASILIA,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch (error) {
    console.error('Erro ao formatar data:', error);
    return 'Data inválida';
  }
};

/**
 * Formatar data para ISO string no timezone de Brasília
 * @param {Date|string} data - Data para formatar
 * @returns {string} Data em formato ISO
 */
export const formatarDataISO = (data) => {
  if (!data) return null;
  const dataObj = converterParaBrasilia(data);
  return dataObj.toISOString();
};

/**
 * Obter timestamp atual no timezone de Brasília
 * @returns {string} Timestamp atual em formato ISO
 */
export const getTimestampBrasilia = () => {
  return getDataAtualBrasilia().toISOString();
};

/**
 * Calcular diferença de tempo em minutos
 * @param {Date|string} dataInicio - Data de início
 * @param {Date|string} dataFim - Data de fim (opcional, usa data atual se não fornecida)
 * @returns {number} Diferença em minutos
 */
export const calcularDiferencaMinutos = (dataInicio, dataFim = null) => {
  if (!dataInicio) return 0;
  
  const inicio = new Date(dataInicio);
  const fim = dataFim ? new Date(dataFim) : getDataAtualBrasilia();
  
  return Math.floor((fim - inicio) / (1000 * 60));
};

/**
 * Formatar tempo em horas e minutos
 * @param {number} minutos - Tempo em minutos
 * @returns {string} Tempo formatado (Xh Ymin)
 */
export const formatarTempo = (minutos) => {
  if (!minutos || minutos <= 0) return '0min';
  
  const horas = Math.floor(minutos / 60);
  const mins = minutos % 60;
  
  if (horas > 0) {
    return `${horas}h ${mins}min`;
  }
  return `${mins}min`;
};

export default {
  TIMEZONE_BRASILIA,
  getDataAtualBrasilia,
  converterParaBrasilia,
  formatarDataBrasil,
  formatarDataSemHora,
  formatarDataISO,
  getTimestampBrasilia,
  calcularDiferencaMinutos,
  formatarTempo
};