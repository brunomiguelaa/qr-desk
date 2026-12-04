const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || 5432;
const DB_NAME = process.env.DB_NAME || 'qrdesk_db';
const DB_USER = process.env.DB_USER || 'postgres';
const DB_PASSWORD = process.env.DB_PASSWORD || '';

async function createBackup() {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(__dirname, '../backups');
    
    // Criar diretório de backup se não existir
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    const backupFile = path.join(backupDir, `backup_${timestamp}.sql`);
    
    // Comando pg_dump
    const command = `pg_dump -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} -d ${DB_NAME} -f "${backupFile}" --verbose --clean --if-exists --create`;
    
    console.log('🔄 Iniciando backup do banco de dados...');
    console.log(`📁 Arquivo de backup: ${backupFile}`);
    
    // Configurar variável de ambiente para senha
    const env = { ...process.env, PGPASSWORD: DB_PASSWORD };
    
    exec(command, { env }, (error, stdout, stderr) => {
      if (error) {
        console.error('❌ Erro ao criar backup:', error);
        return;
      }
      
      if (stderr) {
        console.log('📋 Log do pg_dump:', stderr);
      }
      
      console.log('✅ Backup criado com sucesso!');
      console.log(`📊 Tamanho do arquivo: ${(fs.statSync(backupFile).size / 1024 / 1024).toFixed(2)} MB`);
      
      // Limpar backups antigos (manter apenas os últimos 7)
      cleanOldBackups(backupDir);
    });
    
  } catch (error) {
    console.error('❌ Erro ao criar backup:', error);
  }
}

function cleanOldBackups(backupDir) {
  try {
    const files = fs.readdirSync(backupDir)
      .filter(file => file.startsWith('backup_') && file.endsWith('.sql'))
      .map(file => ({
        name: file,
        path: path.join(backupDir, file),
        time: fs.statSync(path.join(backupDir, file)).mtime
      }))
      .sort((a, b) => b.time - a.time);
    
    // Manter apenas os 7 backups mais recentes
    const filesToDelete = files.slice(7);
    
    filesToDelete.forEach(file => {
      fs.unlinkSync(file.path);
      console.log(`🗑️ Backup antigo removido: ${file.name}`);
    });
    
    if (filesToDelete.length > 0) {
      console.log(`✅ ${filesToDelete.length} backup(s) antigo(s) removido(s)`);
    }
    
  } catch (error) {
    console.error('⚠️ Erro ao limpar backups antigos:', error);
  }
}

async function restoreBackup(backupFile) {
  try {
    if (!fs.existsSync(backupFile)) {
      console.error('❌ Arquivo de backup não encontrado:', backupFile);
      return;
    }
    
    const command = `psql -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} -d postgres -f "${backupFile}"`;
    
    console.log('🔄 Iniciando restauração do banco de dados...');
    console.log(`📁 Arquivo de backup: ${backupFile}`);
    
    const env = { ...process.env, PGPASSWORD: DB_PASSWORD };
    
    exec(command, { env }, (error, stdout, stderr) => {
      if (error) {
        console.error('❌ Erro ao restaurar backup:', error);
        return;
      }
      
      if (stderr) {
        console.log('📋 Log do psql:', stderr);
      }
      
      console.log('✅ Backup restaurado com sucesso!');
    });
    
  } catch (error) {
    console.error('❌ Erro ao restaurar backup:', error);
  }
}

// Verificar argumentos da linha de comando
const args = process.argv.slice(2);

if (args[0] === 'restore' && args[1]) {
  restoreBackup(args[1]);
} else if (args[0] === 'restore') {
  console.error('❌ Uso: node backup-database.js restore <caminho_do_backup>');
} else {
  createBackup();
}

module.exports = { createBackup, restoreBackup };