import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { 
  salaFirestoreService, 
  chamadoFirestoreService, 
  formatarIdentificacaoSala 
} from '../services/firestoreService';
import BrandLogo from '../components/BrandLogo';

const ChamadoPublico = () => {
  const { salaId } = useParams();
  const [formData, setFormData] = useState({
    titulo: '',
    descricao: '',
    solicitante: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sala, setSala] = useState(null);
  const [error, setError] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    const fetchSala = async () => {
      try {
        setLoading(true);
        // Tenta buscar por ID primeiro e depois por número da sala
        let dadosSala = await salaFirestoreService.buscarPorId(salaId);
        if (!dadosSala) {
          dadosSala = await salaFirestoreService.buscarPorNumero(salaId);
        }

        if (dadosSala) {
          setSala(dadosSala);
          setError('');
        } else {
          setError('Sala não encontrada. Verifique o QR Code.');
          setSala(null);
        }
      } catch (err) {
        console.error('Erro ao buscar sala:', err);
        setError('Erro ao carregar os dados da sala.');
        setSala(null);
      } finally {
        setLoading(false);
      }
    };

    if (salaId) {
      fetchSala();
    } else {
      setLoading(false);
    }
  }, [salaId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setValidationErrors({});

    // Validações locais
    const errors = {};
    if (!formData.solicitante || formData.solicitante.trim().length < 2) {
      errors.solicitante = 'O nome deve ter pelo menos 2 caracteres.';
    }
    if (!formData.titulo || formData.titulo.trim().length < 3) {
      errors.titulo = 'O título deve ter pelo menos 3 caracteres.';
    }
    if (!formData.descricao || formData.descricao.trim().length < 5) {
      errors.descricao = 'A descrição deve ter pelo menos 5 caracteres.';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setSubmitting(false);
      return;
    }

    try {
      if (!sala?.id) {
        throw new Error('Sala não identificada.');
      }

      await chamadoFirestoreService.criarPublico({
        salaId: sala.id,
        salaNumero: sala.numero,
        salaNome: sala.nome,
        solicitante: formData.solicitante,
        titulo: formData.titulo,
        descricao: formData.descricao,
        categoria: 'outros',
        prioridade: 'normal'
      });

      setSucesso(true);
      setFormData({
        titulo: '',
        descricao: '',
        solicitante: ''
      });
    } catch (err) {
      console.error('Erro ao criar chamado:', err);
      setError('Erro ao registrar chamado. Verifique sua conexão e tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-slate-600 font-medium">Carregando informações da sala...</p>
        </div>
      </div>
    );
  }

  if (!sala && !loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center max-w-md bg-white p-8 rounded-xl shadow-md">
          <div className="text-5xl mb-4">🏫</div>
          <h1 className="text-2xl font-bold text-red-600">Sala não encontrada</h1>
          <p className="text-gray-600 mt-2">
            Não conseguimos localizar o cadastro desta sala. Por favor, verifique a leitura da etiqueta QR Code.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-lg border border-slate-200/80 p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="flex justify-center mb-4">
            <BrandLogo size="md" theme="light" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">Abertura de Chamado</h1>
          {sala && (
            <div className="mt-2 inline-block bg-indigo-50 text-indigo-700 border border-indigo-100 font-semibold px-4 py-1.5 rounded-full text-sm">
              {formatarIdentificacaoSala(sala.numero, sala.nome)}
            </div>
          )}
          <p className="text-xs text-slate-500 mt-2">
            Pronto Atendimento Técnico • Campus Principal
          </p>
        </div>

        {sucesso ? (
          <div className="p-6 bg-green-50 border border-green-200 rounded-xl text-center">
            <div className="text-4xl mb-2">✅</div>
            <h3 className="text-xl font-bold text-green-900">Chamado Registrado!</h3>
            <p className="text-sm text-green-800 mt-2">
              Nossa equipe técnica foi notificada e o chamado já está visível no painel de atendimento.
            </p>
            <button
              onClick={() => setSucesso(false)}
              className="mt-6 w-full py-2.5 px-4 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition"
            >
              Abrir Novo Chamado
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="solicitante" className="block text-sm font-bold text-gray-800">
                Seu Nome <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="solicitante"
                name="solicitante"
                value={formData.solicitante}
                onChange={handleChange}
                required
                className={`mt-1.5 block w-full px-3.5 py-2.5 bg-white border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-slate-900 placeholder-slate-400 font-medium ${
                  validationErrors.solicitante ? 'border-red-500' : 'border-slate-300'
                }`}
                placeholder="Ex: Maria Silva"
              />
              {validationErrors.solicitante && (
                <p className="mt-1 text-xs text-red-600 font-medium">{validationErrors.solicitante}</p>
              )}
            </div>

            <div>
              <label htmlFor="titulo" className="block text-sm font-bold text-gray-800">
                Título do Problema <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="titulo"
                name="titulo"
                value={formData.titulo}
                onChange={handleChange}
                required
                className={`mt-1.5 block w-full px-3.5 py-2.5 bg-white border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-slate-900 placeholder-slate-400 font-medium ${
                  validationErrors.titulo ? 'border-red-500' : 'border-slate-300'
                }`}
                placeholder="Ex: Projetor sem sinal HDMI"
              />
              {validationErrors.titulo && (
                <p className="mt-1 text-xs text-red-600 font-medium">{validationErrors.titulo}</p>
              )}
            </div>

            <div>
              <label htmlFor="descricao" className="block text-sm font-bold text-gray-800">
                Descrição Detalhada <span className="text-red-500">*</span>
              </label>
              <textarea
                id="descricao"
                name="descricao"
                value={formData.descricao}
                onChange={handleChange}
                required
                rows={4}
                className={`mt-1.5 block w-full px-3.5 py-2.5 bg-white border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-slate-900 placeholder-slate-400 font-medium ${
                  validationErrors.descricao ? 'border-red-500' : 'border-slate-300'
                }`}
                placeholder="Descreva brevemente o que está ocorrendo..."
              />
              {validationErrors.descricao && (
                <p className="mt-1 text-xs text-red-600 font-medium">{validationErrors.descricao}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex justify-center items-center py-3 px-4 rounded-xl shadow-md shadow-indigo-500/20 font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {submitting ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                  </svg>
                  Registrando Chamado...
                </span>
              ) : (
                'Abrir Chamado'
              )}
            </button>
          </form>
        )}

        <div className="mt-6 text-center text-xs text-slate-400">
          Acesso livre para colaboradores e solicitantes — Sem necessidade de login
        </div>
      </div>
    </div>
  );
};

export default ChamadoPublico;