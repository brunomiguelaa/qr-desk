const fs = require('fs');
const path = require('path');
const db = require('../config/database');

async function runMigration() {
  try {
    console.log('Iniciando migração da tabela salas...');
    
    // Ler o arquivo de migração
    const migrationPath = path.join(__dirname, 'migrate_salas.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    // Executar a migração
    await db.query(migrationSQL);
    
    console.log('Migração executada com sucesso!');
    
    // Verificar a estrutura da tabela
    const result = await db.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'salas' 
      ORDER BY ordinal_position
    `);
    
    console.log('Estrutura atual da tabela salas:');
    result.rows.forEach(row => {
      console.log(`- ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'})`);
    });
    
  } catch (error) {
    console.error('Erro ao executar migração:', error);
  } finally {
    process.exit(0);
  }
}

runMigration();