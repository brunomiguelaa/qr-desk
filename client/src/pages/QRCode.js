import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { salaService } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const QRCode = () => {
  const { salaId } = useParams();
  const [sala, setSala] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const gerarQRCodeURL = () => {
    const baseURL = window.location.origin;
    const chamadoURL = `${baseURL}/abrir-chamado/${salaId}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(chamadoURL)}`;
  };

  const imprimirQRCode = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Carregando QR Code..." />
      </div>
    );
  }

  if (error || !sala) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">❌</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Sala não encontrada</h1>
          <p className="text-gray-600">Verifique se o ID da sala está correto.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        {/* Versão para impressão */}
        <div className="print:block hidden">
          <div className="text-center bg-white p-8 rounded-lg shadow-lg">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-slate-900 mb-2">
                QRDesk — Suporte Técnico
              </h1>
              <h2 className="text-xl text-slate-600">
                Instituição de Ensino • Unidade Demo
              </h2>
            </div>

            <div className="border-2 border-slate-300 rounded-lg p-6 mb-6">
              <h3 className="text-2xl font-bold text-indigo-600 mb-4">
                {sala.numero} - {sala.nome}
              </h3>
              
              <div className="flex justify-center mb-6">
                <img 
                  src={gerarQRCodeURL()} 
                  alt="QR Code para abrir chamado"
                  className="w-64 h-64 border border-gray-300 rounded-lg"
                />
              </div>

              <div className="text-lg text-gray-700 mb-4">
                <p className="font-semibold">Como usar:</p>
                <ol className="list-decimal list-inside text-left mt-2 space-y-1">
                  <li>Aponte a câmera do celular para o QR Code</li>
                  <li>Toque no link que aparecer na tela</li>
                  <li>Descreva o problema encontrado</li>
                  <li>Aguarde o atendimento da equipe de TI</li>
                </ol>
              </div>

              <div className="text-sm text-gray-500 border-t pt-4">
                <p>Em caso de urgência, ligue para: <strong>(11) 9999-9999</strong></p>
                <p>Ou procure diretamente a sala de TI</p>
              </div>
            </div>
          </div>
        </div>

        {/* Versão para tela */}
        <div className="print:hidden">
          <div className="text-center bg-white p-8 rounded-lg shadow-lg">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                QR Code da Sala
              </h1>
              <p className="text-gray-600">
                Use este QR Code para abrir chamados nesta sala
              </p>
            </div>

            <div className="border-2 border-slate-300 rounded-lg p-6 mb-6">
              <h3 className="text-2xl font-bold text-indigo-600 mb-4">
                {sala.numero} - {sala.nome}
              </h3>
              
              <div className="flex justify-center mb-6">
                <img 
                  src={gerarQRCodeURL()} 
                  alt="QR Code para abrir chamado"
                  className="w-64 h-64 border border-gray-300 rounded-lg shadow-md"
                />
              </div>

              <div className="text-gray-700 mb-4">
                <p className="font-semibold mb-2">Como usar:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                  <div className="flex items-start space-x-3">
                    <span className="flex-shrink-0 w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm font-bold">1</span>
                    <p>Aponte a câmera do celular para o QR Code</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="flex-shrink-0 w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm font-bold">2</span>
                    <p>Toque no link que aparecer na tela</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="flex-shrink-0 w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm font-bold">3</span>
                    <p>Descreva o problema encontrado</p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <span className="flex-shrink-0 w-6 h-6 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-sm font-bold">4</span>
                    <p>Aguarde o atendimento da equipe</p>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                <p className="text-yellow-800 font-semibold">💡 Dica:</p>
                <p className="text-yellow-700 text-sm">
                  Seja específico na descrição do problema para um atendimento mais rápido!
                </p>
              </div>

              <div className="text-sm text-gray-500 border-t pt-4">
                <p className="mb-1">
                  <strong>Urgência?</strong> Ligue para: <span className="font-mono">(11) 9999-9999</span>
                </p>
                <p>Ou procure diretamente a sala de TI</p>
              </div>
            </div>

            <div className="flex justify-center space-x-4">
              <button
                onClick={imprimirQRCode}
                className="btn-primary"
              >
                🖨️ Imprimir QR Code
              </button>
              
              <button
                onClick={() => window.history.back()}
                className="btn-secondary"
              >
                ← Voltar
              </button>
            </div>

            <div className="mt-6 text-xs text-gray-400">
              <p>URL do QR Code: {window.location.origin}/abrir-chamado/{salaId}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Estilos para impressão */}
      <style jsx>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print\\:block, .print\\:block * {
            visibility: visible;
          }
          .print\\:block {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          @page {
            margin: 1cm;
            size: A4;
          }
        }
      `}</style>
    </div>
  );
};

export default QRCode;