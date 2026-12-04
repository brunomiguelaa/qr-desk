import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { NotificationProvider } from './contexts/NotificationContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Kanban from './pages/Kanban';
import Salas from './pages/Salas';
import Usuarios from './pages/Usuarios';
import Relatorios from './pages/Relatorios';
import ChamadoPublico from './pages/ChamadoPublico';
import QRCodePage from './pages/QRCodePage';

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <SocketProvider>
          <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <div className="App">
              <Routes>
                {/* Rota raiz - redireciona para login */}
                <Route path="/" element={<Navigate to="/login" replace />} />
                
                {/* Rota pública para login */}
                <Route path="/login" element={<Login />} />
                
                {/* Rota pública para abertura de chamados via QR Code */}
                <Route path="/chamado/:salaId" element={<ChamadoPublico />} />
                
                {/* Rota pública para visualização de QR Code */}
                <Route path="/qr/:salaId" element={<QRCodePage />} />
                
                {/* Rotas protegidas com Layout */}
                <Route path="/" element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }>
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="kanban" element={<Kanban />} />
                  <Route path="salas" element={<Salas />} />
                  <Route path="usuarios" element={
                    <ProtectedRoute requiredRole="admin_geral">
                      <Usuarios />
                    </ProtectedRoute>
                  } />
                  <Route path="relatorios" element={<Relatorios />} />
                </Route>
                
                {/* Rota padrão - redireciona para login */}
                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </div>
          </Router>
        </SocketProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;