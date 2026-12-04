import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import { NotificationContext } from '../contexts/NotificationContext';
import LoadingSpinner from '../components/LoadingSpinner';
import BrandLogo from '../components/BrandLogo';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    senha: ''
  });
  const [loading, setLoading] = useState(false);

  const { login, loginDemo, isAuthenticated } = useContext(AuthContext);
  const { showNotification } = useContext(NotificationContext);
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/kanban';
  const authenticated = isAuthenticated();

  useEffect(() => {
    if (authenticated) {
      navigate(from, { replace: true });
    }
  }, [authenticated, navigate, from]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await login(formData.email, formData.senha);
      if (result && result.success === false) {
        showNotification({
          type: 'error',
          title: 'Erro no login',
          message: result.error || 'Credenciais inválidas. Verifique seu e-mail e senha.'
        });
        return;
      }

      showNotification({
        type: 'success',
        title: 'Sucesso',
        message: 'Login realizado com sucesso!'
      });
      navigate(from, { replace: true });
    } catch (error) {
      console.error('Erro no login:', error);
      showNotification({
        type: 'error',
        title: 'Erro no login',
        message: error.message || 'Credenciais inválidas. Verifique seu e-mail e senha.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    loginDemo();
    showNotification({
      type: 'success',
      title: 'Modo Demo Ativado',
      message: 'Você entrou como Administrador Demo com dados fictícios interativos.'
    });
    navigate('/kanban', { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 bg-slate-900 p-8 rounded-2xl shadow-2xl border border-slate-800">
        <div className="text-center">
          <div className="flex justify-center mb-5">
            <BrandLogo size="lg" theme="dark" />
          </div>
          <h2 className="text-2xl font-black text-white">
            Acesso ao Painel Técnico
          </h2>
          <p className="mt-1 text-sm text-slate-400 font-medium">
            Gestão de Chamados em Tempo Real • Unidade Demo
          </p>
        </div>

        <form className="mt-6 space-y-5" onSubmit={handleSubmit} autoComplete="off">
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                E-mail corporativo
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="off"
                required
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="admin@admin"
                value={formData.email}
                onChange={handleChange}
                disabled={loading}
              />
            </div>
            <div>
              <label htmlFor="senha" className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Senha
              </label>
              <input
                id="senha"
                name="senha"
                type="password"
                autoComplete="new-password"
                required
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="••••••••"
                value={formData.senha}
                onChange={handleChange}
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 border border-transparent rounded-xl shadow-lg shadow-indigo-500/20 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-indigo-500 disabled:opacity-50 transition"
            >
              {loading ? (
                <LoadingSpinner size="sm" text="Entrando..." />
              ) : (
                'Entrar no QRDesk'
              )}
            </button>
          </div>
        </form>

        {/* Divisor + Acesso Demo para Portfólio */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-800" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-3 bg-slate-900 text-slate-500 font-semibold uppercase tracking-wider">
              Acesso Rápido
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={handleDemoLogin}
            className="w-full py-3 px-4 rounded-xl text-sm font-bold text-indigo-200 bg-indigo-950/70 hover:bg-indigo-900/80 border border-indigo-500/40 hover:border-indigo-400/70 shadow-md transition flex items-center justify-center gap-2"
          >
            <span>🚀</span>
            <span>Entrar em Modo Demo (Sem Login)</span>
          </button>

          <Link
            to="/chamado/demo-101"
            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-300 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 transition flex items-center justify-center gap-2"
          >
            <span>📱</span>
            <span>Testar Abertura Pública via QR Code (Sala 101)</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
