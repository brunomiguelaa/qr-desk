/**
 * Utilitários para formatação de datas com timezone de Brasília
 */

// Configurar timezone para Brasília
const TIMEZONE_BRASILIA = 'America/Sao_Paulo';

/**
 * Obter data atual no timezone de Brasília
 * @returns {Date} Data atual em Brasília
 */
const getDataAtualBrasilia = () => {
  return new Date(new Date().toLocaleString("en-US", {timeZone: TIMEZONE_BRASILIA}));
};

/**
 * Converter data para timezone de Brasília
 * @param {Date|string} data - Data para converter
 * @returns {Date} Data convertida para Brasília
 */
const converterParaBrasilia = (data) => {
  if (!data) return null;
  const dataObj = new Date(data);
  return new Date(dataObj.toLocaleString("en-US", {timeZone: TIMEZONE_BRASILIA}));
};

/**
 * Formatar data para string no formato brasileiro
 * @param {Date|string} data - Data para formatar
 * @returns {string} Data formatada (dd/MM/yyyy HH:mm)
 */
const formatarDataBrasil = (data) => {
  if (!data) return '-';
  const dataObj = converterParaBrasilia(data);
  return dataObj.toLocaleString('pt-BR', {
    timeZone: TIMEZONE_BRASILIA,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * Formatar data para ISO string no timezone de Brasília
 * @param {Date|string} data - Data para formatar
 * @returns {string} Data em formato ISO
 */
const formatarDataISO = (data) => {
  if (!data) return null;
  const dataObj = converterParaBrasilia(data);
  return dataObj.toISOString();
};

/**
 * Obter timestamp atual no timezone de Brasília
 * @returns {string} Timestamp atual em formato ISO
 */
const getTimestampBrasilia = () => {
  return getDataAtualBrasilia().toISOString();
};

module.exports = {
  TIMEZONE_BRASILIA,
  getDataAtualBrasilia,
  converterParaBrasilia,
  formatarDataBrasil,
  formatarDataISO,
  getTimestampBrasilia
};