import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { salaService, chamadoService } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const AbrirChamado = () => {
  const { salaId } = useParams();
  const navigate = useNavigate();
  
  const [sala, setSala] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const [formData, setFormData] = useState({
    descricao: '',
    prioridade: 'normal',
    professor_nome: '',
    professor_email: ''
  });

  useEffect(() => {
    carregarSala();
  }, [salaId]);

  const carregarSala = async () => {
    try {
      setLoading(true);
      const response = await salaService.buscarPorId(salaId);
      setSala(response.data);
    } catch (error) {
      console.error('Erro ao carregar sala:', error);
      setError('Sala não encontrada');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.descricao.trim()) {
      setError('Por favor, descreva o problema encontrado.');
      return;
    }

    if (!formData.professor_nome.trim()) {
      setError('Por favor, informe seu nome.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      const chamadoData = {
        salaId: sala?.id || String(salaId),
        salaNumero: sala?.numero || '',
        salaNome: sala?.nome || '',
        titulo: formData.titulo || (formData.descricao.length > 30 ? formData.descricao.substring(0, 30) + '...' : formData.descricao),
        descricao: formData.descricao.trim(),
        prioridade: formData.prioridade || 'normal',
        solicitante: formData.professor_nome.trim(),
        professor_nome: formData.professor_nome.trim(),
        professor_email: formData.professor_email.trim() || null
      };

      await chamadoService.criarChamadoPublico(chamadoData);
      setSuccess(true);
      
      // Limpar formulário
      setFormData({
        titulo: '',
        descricao: '',
        prioridade: 'normal',
        professor_nome: '',
        professor_email: ''
      });

    } catch (error) {
      console.error('Erro ao criar chamado:', error);
      setError('Erro ao abrir chamado. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner size="lg" text="Carregando informações da sala..." />
      </div>
    );
  }

  if (error && !sala) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center bg-white p-8 rounded-lg shadow-lg max-w-md">
          <div className="text-6xl mb-4">❌</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Sala não encontrada</h1>
          <p className="text-gray-600 mb-4">Verifique se o QR Code está correto.</p>
          <button
            onClick={() => navigate('/')}
            className="btn-primary"
          >
            Ir para página inicial
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center bg-white p-8 rounded-lg shadow-lg max-w-md">
          <div className="text-6xl mb-4">✅</div>
          <h1 className="text-2xl font-bold text-green-600 mb-2">Chamado Aberto!</h1>
          <p className="text-gray-600 mb-4">
            Seu chamado foi registrado com sucesso. A equipe de TI foi notificada e entrará em contato em breve.
          </p>
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mb-4">
            <p className="text-indigo-800 text-sm">
              <strong>Dica:</strong> Mantenha-se próximo à sala para facilitar o atendimento.
            </p>
          </div>
          <div className="space-y-3">
            <button
              onClick={() => {
                setSuccess(false);
                setFormData({
                  descricao: '',
                  prioridade: 'normal',
                  professor_nome: '',
                  professor_email: ''
                });
              }}
              className="btn-primary w-full"
            >
              Abrir outro chamado
            </button>
            <button
              onClick={() => navigate('/')}
              className="btn-secondary w-full"
            >
              Ir para página inicial
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {/* Header */}
          <div className="bg-indigo-600 text-white p-6">
            <div className="text-center">
              <h1 className="text-2xl font-bold mb-2">Abrir Chamado de TI</h1>
              <p className="text-indigo-100">
                QRDesk — Plataforma de Suporte Técnico
              </p>
            </div>
          </div>

          {/* Informações da Sala */}
          <div className="bg-gray-50 border-b p-4">
            <div className="flex items-center justify-center space-x-4">
              <div className="text-center">
                <p className="text-sm text-gray-600">Sala</p>
                <p className="text-xl font-bold text-gray-900">{sala?.numero}</p>
              </div>
              <div className="text-2xl text-gray-400">•</div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Local</p>
                <p className="text-lg font-medium text-gray-900">{sala?.nome}</p>
              </div>
            </div>
          </div>

          {/* Formulário */}
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center">
                  <span className="text-red-500 mr-2">⚠️</span>
                  <p className="text-red-700">{error}</p>
                </div>
              </div>
            )}

            {/* Nome do Professor */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Seu Nome *
              </label>
              <input
                type="text"
                name="professor_nome"
                value={formData.professor_nome}
                onChange={handleInputChange}
                placeholder="Digite seu nome completo"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                required
              />
            </div>

            {/* Email do Professor (opcional) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Seu Email (opcional)
              </label>
              <input
                type="email"
                name="professor_email"
                value={formData.professor_email}
                onChange={handleInputChange}
                placeholder="seu.email@qrdesk.app"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Opcional: para receber atualizações sobre o chamado
              </p>
            </div>

            {/* Prioridade */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Urgência do Problema
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="prioridade"
                    value="normal"
                    checked={formData.prioridade === 'normal'}
                    onChange={handleInputChange}
                    className="mr-3"
                  />
                  <div>
                    <p className="font-medium text-gray-900">📋 Normal</p>
                    <p className="text-xs text-gray-500">Problema que pode aguardar</p>
                  </div>
                </label>
                
                <label className="flex items-center p-3 border border-red-300 rounded-lg cursor-pointer hover:bg-red-50">
                  <input
                    type="radio"
                    name="prioridade"
                    value="urgente"
                    checked={formData.prioridade === 'urgente'}
                    onChange={handleInputChange}
                    className="mr-3"
                  />
                  <div>
                    <p className="font-medium text-red-700">🚨 Urgente</p>
                    <p className="text-xs text-red-500">Impede o andamento da atividade</p>
                  </div>
                </label>
              </div>
            </div>

            {/* Descrição do Problema */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Descrição do Problema *
              </label>
              <textarea
                name="descricao"
                value={formData.descricao}
                onChange={handleInputChange}
                placeholder="Descreva detalhadamente o problema encontrado. Ex: Computador não liga, projetor sem imagem, internet lenta, etc."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                rows={4}
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Seja específico para um atendimento mais rápido
              </p>
            </div>

            {/* Exemplos de problemas */}
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
              <p className="text-indigo-800 font-medium mb-2">💡 Exemplos de descrição:</p>
              <ul className="text-indigo-700 text-sm space-y-1">
                <li>• "Computador não liga - LED vermelho aceso"</li>
                <li>• "Projetor ligado mas sem imagem na tela"</li>
                <li>• "Internet muito lenta - sites não carregam"</li>
                <li>• "Som do computador não funciona"</li>
                <li>• "Tela azul no computador com erro"</li>
              </ul>
            </div>

            {/* Botões */}
            <div className="flex space-x-4">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <div className="flex items-center justify-center">
                    <LoadingSpinner size="sm" />
                    <span className="ml-2">Abrindo chamado...</span>
                  </div>
                ) : (
                  '🚀 Abrir Chamado'
                )}
              </button>
              
              <button
                type="button"
                onClick={() => navigate('/')}
                className="btn-secondary"
              >
                Cancelar
              </button>
            </div>
          </form>

          {/* Footer */}
          <div className="bg-gray-50 border-t p-4 text-center">
            <p className="text-sm text-gray-600">
              <strong>Urgência?</strong> Ligue para: <span className="font-mono">(11) 9999-9999</span>
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Ou procure diretamente a sala de TI
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AbrirChamado;