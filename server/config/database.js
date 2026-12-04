const { Pool } = require('pg');
require('dotenv').config();

const useSocket = String(process.env.DB_USE_SOCKET || '0') === '1';
const socketHost = process.env.DB_INSTANCE_CONNECTION_NAME
  ? `/cloudsql/${process.env.DB_INSTANCE_CONNECTION_NAME}`
  : process.env.DB_SOCKET_PATH || null;

const pool = new Pool(
  useSocket && socketHost
    ? {
        host: socketHost,
        database: process.env.DB_NAME || 'qrdesk_db',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
        options: '--timezone=America/Sao_Paulo'
      }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        database: process.env.DB_NAME || 'qrdesk_db',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
        options: '--timezone=America/Sao_Paulo'
      }
);

// Evento para log de conexões
pool.on('connect', () => {
  console.log('🔗 Nova conexão estabelecida com o banco de dados');
});

pool.on('error', (err) => {
  console.error('❌ Erro inesperado no cliente do banco:', err);
  process.exit(-1);
});

// Função para testar conexão
const testConnection = async () => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    console.log('✅ Conexão com banco de dados estabelecida:', result.rows[0].now);
    return true;
  } catch (err) {
    console.error('❌ Erro ao conectar com banco de dados:', err);
    return false;
  }
};

// Função para executar queries
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('📊 Query executada:', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('❌ Erro na query:', { text, error: error.message });
    throw error;
  }
};

// Função para transações
const transaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  pool,
  query,
  transaction,
  testConnection
};
