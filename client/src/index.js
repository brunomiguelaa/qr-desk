import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import './services/firebase';

// Configuração global para desenvolvimento
if (process.env.NODE_ENV === 'development') {
  console.log('🚀 Sistema de Chamados - Modo Desenvolvimento');
  console.log('📱 Versão:', process.env.REACT_APP_VERSION || '1.0.0');
  console.log('🌐 API URL:', process.env.REACT_APP_API_URL || 'http://localhost:5000');
}

// Configurar tratamento global de erros
window.addEventListener('unhandledrejection', (event) => {
  console.error('Erro não tratado:', event.reason);
  if (process.env.NODE_ENV === 'production') {
    // Em produção, enviar para serviço de monitoramento
  }
});

window.addEventListener('error', (event) => {
  console.error('Erro JavaScript:', event.error);
  if (process.env.NODE_ENV === 'production') {
    // Em produção, enviar para serviço de monitoramento
  }
});

// Criar root do React 18
const root = ReactDOM.createRoot(document.getElementById('root'));

// Renderizar aplicação
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);