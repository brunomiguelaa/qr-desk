import React, { createContext, useContext, useState, useCallback } from 'react';

const NotificationContext = createContext();

export { NotificationContext };

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification deve ser usado dentro de um NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);

  const removeNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  }, []);

  const showNotification = useCallback(({
    type = 'info',
    title,
    message,
    sala_numero,
    sala_nome,
    solicitante,
    duration = 6000,
    action = null
  }) => {
    const id = Date.now() + Math.random();
    
    const notification = {
      id,
      type,
      title,
      message,
      sala_numero,
      sala_nome,
      solicitante,
      duration,
      action,
      createdAt: new Date()
    };

    setNotifications(prev => [...prev, notification]);

    // Auto remove após duration
    if (duration > 0) {
      setTimeout(() => {
        removeNotification(id);
      }, duration);
    }

    return id;
  }, [removeNotification]);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  // Funções de conveniência
  const showSuccess = useCallback((title, message, options = {}) => {
    return showNotification({
      type: 'success',
      title,
      message,
      ...options
    });
  }, [showNotification]);

  const showError = useCallback((title, message, options = {}) => {
    return showNotification({
      type: 'error',
      title,
      message,
      duration: 7000,
      ...options
    });
  }, [showNotification]);

  const showWarning = useCallback((title, message, options = {}) => {
    return showNotification({
      type: 'warning',
      title,
      message,
      duration: 6000,
      ...options
    });
  }, [showNotification]);

  const showInfo = useCallback((title, message, options = {}) => {
    return showNotification({
      type: 'info',
      title,
      message,
      ...options
    });
  }, [showNotification]);

  const value = {
    notifications,
    showNotification,
    removeNotification,
    clearAllNotifications,
    showSuccess,
    showError,
    showWarning,
    showInfo
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <NotificationContainer />
    </NotificationContext.Provider>
  );
};

// Componente para renderizar as notificações
const NotificationContainer = () => {
  const { notifications, removeNotification } = useNotification();

  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col space-y-3 max-w-sm sm:max-w-md w-[calc(100vw-2.5rem)] sm:w-96 pointer-events-none">
      {notifications.map((notification) => (
        <NotificationItem
          key={notification.id}
          notification={notification}
          onRemove={removeNotification}
        />
      ))}
    </div>
  );
};

const NotificationItem = ({ notification, onRemove }) => {
  const { id, type, title, message, sala_numero, sala_nome, solicitante, action } = notification;

  const typeConfig = {
    info: {
      card: 'bg-slate-900/95 border-indigo-500/70 shadow-2xl shadow-indigo-950/80 ring-1 ring-indigo-500/30',
      badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
      icon: '🔔',
      defaultTitle: 'Novo Chamado'
    },
    warning: {
      card: 'bg-slate-900/95 border-amber-500/80 shadow-2xl shadow-amber-950/80 ring-2 ring-amber-500/40 animate-pulse',
      badge: 'bg-amber-500/25 text-amber-300 border-amber-400/50',
      icon: '🚨',
      defaultTitle: 'Chamado Urgente'
    },
    success: {
      card: 'bg-slate-900/95 border-emerald-500/70 shadow-2xl shadow-emerald-950/80 ring-1 ring-emerald-500/30',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
      icon: '✅',
      defaultTitle: 'Sucesso'
    },
    error: {
      card: 'bg-slate-900/95 border-rose-500/80 shadow-2xl shadow-rose-950/80 ring-1 ring-rose-500/40',
      badge: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
      icon: '❌',
      defaultTitle: 'Erro'
    }
  };

  const config = typeConfig[type] || typeConfig.info;

  return (
    <div className={`
      pointer-events-auto w-full backdrop-blur-md border rounded-2xl p-4 transition-all duration-300 ease-out transform shadow-lg
      ${config.card}
    `}>
      {/* Top Header: Badge + Close Button */}
      <div className="flex items-center justify-between gap-2">
        <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${config.badge}`}>
          <span className="text-sm">{config.icon}</span>
          <span>{title || config.defaultTitle}</span>
        </div>

        <button
          onClick={() => onRemove(id)}
          className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition flex items-center justify-center text-xs font-bold"
          title="Fechar notificação"
        >
          ✕
        </button>
      </div>

      {/* Identificação da Sala (se houver sala_numero) */}
      {sala_numero && (
        <div className="mt-2.5 flex items-center flex-wrap gap-x-2 gap-y-1">
          <span className="text-base font-black text-indigo-400">
            {sala_numero}
          </span>
          {sala_nome && sala_nome.trim() !== sala_numero.replace(/sala/i, '').trim() && (
            <span className="text-xs font-semibold text-slate-300">
              — {sala_nome}
            </span>
          )}
        </div>
      )}

      {/* Mensagem / Título do chamado */}
      {message && (
        <p className={`text-sm font-medium text-slate-100 leading-snug break-words ${sala_numero ? 'mt-1.5' : 'mt-2.5'}`}>
          {message}
        </p>
      )}

      {/* Solicitante (se informado) */}
      {solicitante && (
        <p className="mt-2 text-xs text-slate-400 font-medium flex items-center gap-1">
          <span>👤</span>
          <span>{solicitante}</span>
        </p>
      )}

      {/* Ação interativa (se houver) */}
      {action && (
        <div className="mt-3 pt-2.5 border-t border-slate-800 flex justify-end">
          <button
            onClick={action.onClick}
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 underline hover:no-underline transition"
          >
            {action.label}
          </button>
        </div>
      )}
    </div>
  );
};