-- Script de configuração inicial do PostgreSQL
-- Execute este script como superusuário (postgres) antes de executar o schema principal

-- Criar banco de dados se não existir
SELECT 'CREATE DATABASE qrdesk_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'qrdesk_db')\gexec

-- Conectar ao banco de dados
\c qrdesk_db;

-- Criar usuário específico para a aplicação (altere a senha antes de executar)
DO
$do$
BEGIN
   IF NOT EXISTS (
      SELECT FROM pg_catalog.pg_roles
      WHERE  rolname = 'qrdesk_user') THEN

      CREATE ROLE qrdesk_user LOGIN PASSWORD 'ALTERE_ESTA_SENHA_FORTE';
   END IF;
END
$do$;

-- Conceder permissões ao usuário
GRANT CONNECT ON DATABASE qrdesk_db TO qrdesk_user;
GRANT USAGE ON SCHEMA public TO qrdesk_user;
GRANT CREATE ON SCHEMA public TO qrdesk_user;

-- Configurações de performance para o banco
ALTER SYSTEM SET shared_buffers = '256MB';
ALTER SYSTEM SET effective_cache_size = '1GB';
ALTER SYSTEM SET maintenance_work_mem = '64MB';
ALTER SYSTEM SET checkpoint_completion_target = 0.9;
ALTER SYSTEM SET wal_buffers = '16MB';
ALTER SYSTEM SET default_statistics_target = 100;
ALTER SYSTEM SET random_page_cost = 1.1;
ALTER SYSTEM SET effective_io_concurrency = 200;

-- Recarregar configurações
SELECT pg_reload_conf();

-- Configurar timezone
SET timezone = 'America/Sao_Paulo';

-- Mostrar informações do banco
SELECT 
    'Banco de dados configurado com sucesso!' as status,
    current_database() as database_name,
    current_user as current_user,
    version() as postgresql_version;