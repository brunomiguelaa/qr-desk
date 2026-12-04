import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  // Mostrar loading enquanto verifica autenticação
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-500 mx-auto mb-4"></div>
          <p className="text-slate-400">Carregando...</p>
        </div>
      </div>
    );
  }

  // Redirecionar para login se não autenticado
  if (!isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Verificar role específico se necessário
  if (requiredRole) {
    const hasRequiredRole = () => {
      switch (requiredRole) {
        case 'admin_geral':
          return user?.tipo === 'admin_geral';
        case 'tecnico_apoio':
          return user?.tipo === 'tecnico_apoio' || user?.tipo === 'admin_geral';
        default:
          return true;
      }
    };

    if (!hasRequiredRole()) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4">
          <div className="text-center">
            <div className="bg-red-950/60 border border-red-800/80 text-red-200 px-6 py-5 rounded-2xl max-w-md shadow-xl">
              <h3 className="font-bold text-lg mb-2">Acesso Negado</h3>
              <p className="text-sm text-red-300">Você não tem permissão para acessar esta página.</p>
            </div>
          </div>
        </div>
      );
    }
  }

  return children;
};

export default ProtectedRoute;