const errorHandler = (err, req, res, next) => {
  console.error('Erro capturado pelo middleware:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });

  // Erro de validação do Joi
  if (err.isJoi) {
    return res.status(400).json({
      success: false,
      message: 'Dados inválidos',
      errors: err.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }))
    });
  }

  // Erro de sintaxe JSON
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'JSON inválido'
    });
  }

  // Erro de token JWT
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Token inválido'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expirado'
    });
  }

  // Erro de banco de dados
  if (err.code) {
    switch (err.code) {
      case '23505': // Violação de constraint única
        return res.status(409).json({
          success: false,
          message: 'Dados já existem no sistema'
        });
      
      case '23503': // Violação de foreign key
        return res.status(400).json({
          success: false,
          message: 'Referência inválida'
        });
      
      case '23502': // Violação de not null
        return res.status(400).json({
          success: false,
          message: 'Campo obrigatório não informado'
        });
      
      case '42P01': // Tabela não existe
        return res.status(500).json({
          success: false,
          message: 'Erro de configuração do banco de dados'
        });
      
      default:
        console.error('Erro de banco não tratado:', err.code, err.message);
    }
  }

  // Erro de limite de tamanho de arquivo
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      message: 'Arquivo muito grande'
    });
  }

  // Erro de limite de campos
  if (err.code === 'LIMIT_FIELD_COUNT') {
    return res.status(413).json({
      success: false,
      message: 'Muitos campos enviados'
    });
  }

  // Erro de rate limiting
  if (err.status === 429) {
    return res.status(429).json({
      success: false,
      message: 'Muitas tentativas. Tente novamente mais tarde.'
    });
  }

  // Erro personalizado com status
  if (err.status) {
    return res.status(err.status).json({
      success: false,
      message: err.message || 'Erro no servidor'
    });
  }

  // Erro genérico
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'Erro interno do servidor' 
    : err.message;

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;