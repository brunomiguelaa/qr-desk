-- Adicionar campo solicitante à tabela chamados
ALTER TABLE chamados ADD COLUMN IF NOT EXISTS solicitante VARCHAR(100);

-- Comentário explicativo
COMMENT ON COLUMN chamados.solicitante IS 'Nome da pessoa que solicitou o chamado (para chamados públicos via QR Code)';