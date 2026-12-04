const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  // Configurar proxy para API se necessário
  app.use(
    '/api',
    createProxyMiddleware({
      target: 'http://localhost:3001',
      changeOrigin: true,
    })
  );

  // Configurar fallback para SPA - todas as rotas que não são API devem retornar index.html
  app.use((req, res, next) => {
    // Se a requisição não é para um arquivo estático e não é para API
    if (!req.path.includes('.') && !req.path.startsWith('/api')) {
      // Servir o index.html para permitir que o React Router funcione
      req.url = '/';
    }
    next();
  });
};