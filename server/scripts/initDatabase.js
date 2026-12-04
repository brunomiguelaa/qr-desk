const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'qrdesk_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

async function initDatabase() {
  try {
    console.log('🔄 Iniciando configuração do banco de dados QRDesk...');

    // Ler o arquivo de schema
    const schemaPath = path.join(__dirname, '../database/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // Executar o schema
    await pool.query(schema);
    console.log('✅ Schema do banco de dados criado com sucesso!');

    // Inserir dados fictícios genéricos para demonstração
    const salasExemplo = [
      { numero: '101', nome: 'Laboratório de Informática 01', andar: '1', bloco: 'A', descricao: 'Campus Principal — 30 estações de trabalho' },
      { numero: '102', nome: 'Laboratório de Informática 02', andar: '1', bloco: 'A', descricao: 'Campus Principal — 25 estações de trabalho' },
      { numero: '103', nome: 'Sala Multiuso 01', andar: '1', bloco: 'A', descricao: 'Sala equipada com projetor e sistema de áudio' },
      { numero: '201', nome: 'Auditório Principal', andar: '2', bloco: 'A', descricao: 'Auditório com projeção 4K e mesa de som' },
      { numero: '202', nome: 'Sala de Reuniões 01', andar: '2', bloco: 'A', descricao: 'Sala equipada com TV e videoconferência' },
      { numero: '203', nome: 'Espaço Colaborativo', andar: '2', bloco: 'A', descricao: 'Área de trabalho compartilhada' },
      { numero: '301', nome: 'Biblioteca Central', andar: '3', bloco: 'A', descricao: 'Estações de pesquisa e rede Wi-Fi dedicada' },
      { numero: '302', nome: 'Laboratório Multidisciplinar', andar: '3', bloco: 'A', descricao: 'Unidade Demo — Bancadas técnicas' },
      { numero: '101B', nome: 'Sala de Treinamento B1', andar: '1', bloco: 'B', descricao: 'Bloco B — Térreo' },
      { numero: '201B', nome: 'Laboratório de Inovação', andar: '2', bloco: 'B', descricao: 'Bloco B — 2º andar' }
    ];

    for (const sala of salasExemplo) {
      const qrCodeData = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/chamado/${sala.numero}`;

      await pool.query(`
        INSERT INTO salas (numero, nome, andar, bloco, descricao, qr_code)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (numero) DO NOTHING
      `, [sala.numero, sala.nome, sala.andar, sala.bloco, sala.descricao, qrCodeData]);
    }

    console.log('✅ Salas fictícias de demonstração criadas com sucesso!');

    // Criar usuários iniciais somente a partir das variáveis de ambiente
    const adminEmail = process.env.SEED_ADMIN_EMAIL;
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    if (adminEmail && adminPassword) {
      const adminHash = await bcrypt.hash(adminPassword, 10);
      await pool.query(`
        INSERT INTO usuarios (nome, email, senha_hash, tipo)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (email) DO NOTHING
      `, ['Administrador Demo', adminEmail, adminHash, 'admin_geral']);
      console.log(`✅ Usuário administrador criado: ${adminEmail}`);
    } else {
      console.log('ℹ️ SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD não definidos; criação do admin inicial ignorada.');
    }

    const techEmail = process.env.SEED_TECH_EMAIL;
    const techPassword = process.env.SEED_TECH_PASSWORD;
    if (techEmail && techPassword) {
      const techHash = await bcrypt.hash(techPassword, 10);
      await pool.query(`
        INSERT INTO usuarios (nome, email, senha_hash, tipo)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (email) DO NOTHING
      `, ['Técnico Demo', techEmail, techHash, 'tecnico_apoio']);
      console.log(`✅ Usuário técnico criado: ${techEmail}`);
    } else {
      console.log('ℹ️ SEED_TECH_EMAIL / SEED_TECH_PASSWORD não definidos; criação do técnico inicial ignorada.');
    }

    console.log('\n🎉 Banco de dados QRDesk inicializado com sucesso!');
  } catch (error) {
    console.error('❌ Erro ao configurar banco de dados:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  initDatabase();
}

module.exports = { initDatabase };
