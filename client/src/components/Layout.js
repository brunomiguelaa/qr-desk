import React, { useState, useContext } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import BrandLogo from './BrandLogo';

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarMinimized, setSidebarMinimized] = useState(() => {
    return localStorage.getItem('sidebar_minimized') === 'true';
  });

  const { user, logout, isAdmin, isDemo } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  const toggleSidebarMinimized = () => {
    const newState = !sidebarMinimized;
    setSidebarMinimized(newState);
    localStorage.setItem('sidebar_minimized', String(newState));
  };

  const navigation = [
    {
      name: 'Painel',
      href: '/kanban',
      icon: '📋',
      current: location.pathname === '/kanban'
    },
    {
      name: 'Estatísticas',
      href: '/dashboard',
      icon: '📊',
      current: location.pathname === '/dashboard'
    },
    {
      name: 'Salas',
      href: '/salas',
      icon: '🏫',
      current: location.pathname === '/salas'
    },
    {
      name: 'Relatórios',
      href: '/relatorios',
      icon: '📈',
      current: location.pathname === '/relatorios'
    }
  ];

  if (isAdmin()) {
    navigation.push({
      name: 'Usuários',
      href: '/usuarios',
      icon: '👥',
      current: location.pathname === '/usuarios'
    });
  }

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 font-sans">
      {/* Sidebar para mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative flex flex-col w-64 bg-slate-900 h-full shadow-2xl border-r border-slate-800">
            {/* Header da Logo */}
            <div className="flex items-center justify-between h-20 px-4 bg-slate-950 border-b border-slate-800">
              <BrandLogo size="sm" theme="dark" />
              <button
                onClick={() => setSidebarOpen(false)}
                className="text-slate-400 hover:text-white text-xl font-bold p-2"
              >
                ✕
              </button>
            </div>
            <nav className="flex-1 px-4 py-6 space-y-2">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center px-3.5 py-2.5 text-sm font-bold rounded-xl transition-all
                    ${item.current 
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    }
                  `}
                >
                  <span className="mr-3 text-lg">{item.icon}</span>
                  {item.name}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Sidebar para desktop */}
      <div className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:bg-slate-900 lg:border-r lg:border-slate-800 transition-all duration-300 shadow-xl ${
        sidebarMinimized ? 'lg:w-20' : 'lg:w-64'
      }`}>
        {/* Header da Logo */}
        <div 
          className="flex items-center justify-center h-20 px-3 bg-slate-950 border-b border-slate-800 cursor-pointer hover:bg-slate-900/90 transition-colors"
          onClick={toggleSidebarMinimized}
          title={sidebarMinimized ? "Expandir menu" : "Minimizar menu"}
        >
          <BrandLogo compact={sidebarMinimized} size="sm" theme="dark" />
        </div>
        
        <nav className="flex-1 px-3 py-6 space-y-2">
          {navigation.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={`
                flex items-center px-3.5 py-2.5 text-sm font-bold rounded-xl transition-all
                ${item.current 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }
                ${sidebarMinimized ? 'justify-center' : ''}
              `}
              title={sidebarMinimized ? item.name : ''}
            >
              <span className={`text-lg ${sidebarMinimized ? '' : 'mr-3'}`}>{item.icon}</span>
              {!sidebarMinimized && item.name}
            </Link>
          ))}
        </nav>
      </div>

      {/* Conteúdo principal */}
      <div className={`transition-all duration-300 ${sidebarMinimized ? 'lg:pl-20' : 'lg:pl-64'}`}>
        {/* Header Superior */}
        <header className="bg-slate-900/90 backdrop-blur-md shadow-sm border-b border-slate-800 sticky top-0 z-30">
          <div className="flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 text-slate-400 hover:text-white"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              
              <h1 className="ml-2 text-xl font-black text-white lg:ml-0">
                {navigation.find(item => item.current)?.name || 'QRDesk'}
              </h1>
            </div>

            {/* Menu do usuário */}
            <div className="flex items-center space-x-3">
              {isDemo && (
                <div className="flex items-center space-x-2">
                  <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-950/90 text-indigo-300 border border-indigo-500/40">
                    <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
                    Modo Demo
                  </span>
                  <button
                    onClick={() => window.open('/chamado/demo-101', '_blank')}
                    className="px-3 py-1.5 text-xs font-bold text-indigo-200 bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 rounded-xl transition"
                    title="Abrir formulário público de chamado via QR Code em nova aba"
                  >
                    📱 Simular QR
                  </button>
                </div>
              )}

              <div className="flex items-center space-x-3">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold text-white">{user?.nome || 'Usuário'}</p>
                  <p className="text-xs text-slate-400 font-medium">
                    {user?.tipo === 'admin_geral' ? '👑 Administrador' : '🛠️ Técnico de TI'}
                  </p>
                </div>
                
                <button
                  onClick={handleLogout}
                  className="px-3.5 py-1.5 text-xs font-bold text-rose-300 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 rounded-xl transition shadow-xs"
                  title="Sair do sistema"
                >
                  Sair 🚪
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Conteúdo da página */}
        <main className="p-4 sm:p-6 lg:p-8">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
};

export default Layout;