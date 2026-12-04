-- Schema do QRDesk (Service Desk via QR Code)
-- Criado para PostgreSQL

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum para tipos de usuário
CREATE TYPE user_type AS ENUM ('admin_geral', 'tecnico_apoio');

-- Enum para status dos chamados
CREATE TYPE chamado_status AS ENUM ('aberto', 'em_atendimento', 'finalizado');

-- Enum para prioridade dos chamados
CREATE TYPE chamado_prioridade AS ENUM ('normal', 'urgente');

-- Tabela de usuários
CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    tipo user_type NOT NULL,
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de salas
CREATE TABLE salas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero VARCHAR(20) UNIQUE NOT NULL,
    nome VARCHAR(100),
    andar VARCHAR(10),
    bloco VARCHAR(10),
    descricao TEXT,
    capacidade INTEGER,
    equipamentos JSONB,
    qr_code TEXT, -- Dados do QR Code
    qr_code_image TEXT, -- Base64 da imagem do QR Code
    ativo BOOLEAN DEFAULT true,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de chamados
CREATE TABLE chamados (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero SERIAL UNIQUE NOT NULL,
    sala_id UUID NOT NULL REFERENCES salas(id),
    usuario_id UUID REFERENCES usuarios(id), -- Usuário que criou o chamado
    tecnico_id UUID REFERENCES usuarios(id), -- Técnico responsável
    titulo VARCHAR(200) NOT NULL,
    categoria VARCHAR(50) DEFAULT 'geral',
    status chamado_status DEFAULT 'aberto',
    prioridade chamado_prioridade DEFAULT 'normal',
    descricao TEXT,
    observacoes TEXT,
    tempo_abertura TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    tempo_atendimento TIMESTAMP,
    tempo_finalizacao TIMESTAMP,
    tempo_resposta_minutos INTEGER, -- Calculado automaticamente
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de histórico de status dos chamados
CREATE TABLE chamados_historico (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chamado_id UUID NOT NULL REFERENCES chamados(id),
    status_anterior chamado_status,
    status_novo chamado_status NOT NULL,
    usuario_id UUID REFERENCES usuarios(id),
    observacao TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de observações dos chamados
CREATE TABLE chamados_observacoes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chamado_id UUID NOT NULL REFERENCES chamados(id),
    usuario_id UUID NOT NULL REFERENCES usuarios(id),
    observacao TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de configurações do sistema
CREATE TABLE configuracoes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chave VARCHAR(100) UNIQUE NOT NULL,
    valor TEXT NOT NULL,
    descricao TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para performance
CREATE INDEX idx_chamados_sala_id ON chamados(sala_id);
CREATE INDEX idx_chamados_usuario_id ON chamados(usuario_id);
CREATE INDEX idx_chamados_tecnico_id ON chamados(tecnico_id);
CREATE INDEX idx_chamados_status ON chamados(status);
CREATE INDEX idx_chamados_prioridade ON chamados(prioridade);
CREATE INDEX idx_chamados_categoria ON chamados(categoria);
CREATE INDEX idx_chamados_numero ON chamados(numero);
CREATE INDEX idx_chamados_tempo_abertura ON chamados(tempo_abertura);
CREATE INDEX idx_chamados_ativo ON chamados(ativo);
CREATE INDEX idx_salas_ativo ON salas(ativo);
CREATE INDEX idx_usuarios_ativo ON usuarios(ativo);
CREATE INDEX idx_chamados_historico_chamado_id ON chamados_historico(chamado_id);
CREATE INDEX idx_chamados_observacoes_chamado_id ON chamados_observacoes(chamado_id);

-- Triggers para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON usuarios
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_salas_updated_at BEFORE UPDATE ON salas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chamados_updated_at BEFORE UPDATE ON chamados
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_configuracoes_updated_at BEFORE UPDATE ON configuracoes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger para calcular tempo de resposta automaticamente
CREATE OR REPLACE FUNCTION calcular_tempo_resposta()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'finalizado' AND OLD.status != 'finalizado' THEN
        NEW.tempo_finalizacao = CURRENT_TIMESTAMP;
        NEW.tempo_resposta_minutos = EXTRACT(EPOCH FROM (NEW.tempo_finalizacao - NEW.tempo_abertura)) / 60;
    END IF;
    
    IF NEW.status = 'em_atendimento' AND OLD.status = 'aberto' THEN
        NEW.tempo_atendimento = CURRENT_TIMESTAMP;
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_calcular_tempo_resposta BEFORE UPDATE ON chamados
    FOR EACH ROW EXECUTE FUNCTION calcular_tempo_resposta();

-- Trigger para criar histórico automaticamente
CREATE OR REPLACE FUNCTION criar_historico_chamado()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
        INSERT INTO chamados_historico (chamado_id, status_anterior, status_novo, usuario_id)
        VALUES (NEW.id, OLD.status, NEW.status, NEW.tecnico_id);
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_criar_historico_chamado AFTER UPDATE ON chamados
    FOR EACH ROW EXECUTE FUNCTION criar_historico_chamado();

-- Inserir configurações padrão
INSERT INTO configuracoes (chave, valor, descricao) VALUES
('tempo_urgente_minutos', '5', 'Tempo em minutos para um chamado se tornar urgente'),
('notificacao_ativa', 'true', 'Se as notificações estão ativas'),
('max_chamados_simultaneos', '50', 'Máximo de chamados simultâneos permitidos');

-- Os usuários iniciais (administrador/técnico) devem ser criados via script
-- `server/scripts/initDatabase.js` utilizando as variáveis SEED_* definidas no `.env`.

-- Views úteis para relatórios
CREATE VIEW view_chamados_completos AS
SELECT 
    c.id,
    c.numero,
    c.titulo,
    c.categoria,
    c.status,
    c.prioridade,
    c.descricao,
    c.observacoes,
    c.tempo_abertura,
    c.tempo_atendimento,
    c.tempo_finalizacao,
    c.tempo_resposta_minutos,
    c.ativo,
    s.numero as sala_numero,
    s.andar as sala_andar,
    s.bloco as sala_bloco,
    u_criador.nome as usuario_nome,
    u_criador.email as usuario_email,
    u_tecnico.nome as tecnico_nome,
    u_tecnico.email as tecnico_email
FROM chamados c
LEFT JOIN salas s ON c.sala_id = s.id
LEFT JOIN usuarios u_criador ON c.usuario_id = u_criador.id
LEFT JOIN usuarios u_tecnico ON c.tecnico_id = u_tecnico.id;

CREATE VIEW view_estatisticas_salas AS
SELECT 
    s.id,
    s.numero,
    s.andar,
    s.bloco,
    COUNT(c.id) as total_chamados,
    COUNT(CASE WHEN c.status = 'aberto' THEN 1 END) as chamados_abertos,
    COUNT(CASE WHEN c.status = 'em_atendimento' THEN 1 END) as chamados_em_atendimento,
    COUNT(CASE WHEN c.status = 'finalizado' THEN 1 END) as chamados_finalizados,
    AVG(c.tempo_resposta_minutos) as tempo_medio_resposta
FROM salas s
LEFT JOIN chamados c ON s.id = c.sala_id AND c.ativo = true
WHERE s.ativo = true
GROUP BY s.id, s.numero, s.andar, s.bloco;