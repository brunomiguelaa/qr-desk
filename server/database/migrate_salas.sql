-- Migração para adicionar campos ausentes na tabela salas

-- Adicionar campo nome
ALTER TABLE salas ADD COLUMN IF NOT EXISTS nome VARCHAR(100);

-- Adicionar campo capacidade
ALTER TABLE salas ADD COLUMN IF NOT EXISTS capacidade INTEGER;

-- Adicionar campo equipamentos
ALTER TABLE salas ADD COLUMN IF NOT EXISTS equipamentos JSONB;

-- Renomear qr_code_data para qr_code (se existir)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'salas' AND column_name = 'qr_code_data') THEN
        ALTER TABLE salas RENAME COLUMN qr_code_data TO qr_code;
    END IF;
END $$;

-- Adicionar qr_code se não existir
ALTER TABLE salas ADD COLUMN IF NOT EXISTS qr_code TEXT;

-- Renomear created_at para criado_em (se existir)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'salas' AND column_name = 'created_at') THEN
        ALTER TABLE salas RENAME COLUMN created_at TO criado_em;
    END IF;
END $$;

-- Adicionar criado_em se não existir
ALTER TABLE salas ADD COLUMN IF NOT EXISTS criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Renomear updated_at para atualizado_em (se existir)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'salas' AND column_name = 'updated_at') THEN
        ALTER TABLE salas RENAME COLUMN updated_at TO atualizado_em;
    END IF;
END $$;

-- Adicionar atualizado_em se não existir
ALTER TABLE salas ADD COLUMN IF NOT EXISTS atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Remover NOT NULL constraint do qr_code se existir
ALTER TABLE salas ALTER COLUMN qr_code DROP NOT NULL;