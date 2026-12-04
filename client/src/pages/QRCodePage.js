import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { salaService } from '../services/api';
import { formatarIdentificacaoSala } from '../services/firestoreService';
import BrandLogo from '../components/BrandLogo';

const QRCodePage = () => {
  const { salaId } = useParams();
  const [sala, setSala] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  const qrCodeUrl = `${window.location.origin}/chamado/${salaId}`;

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-500 mx-auto"></div>
          <p className="mt-4 text-slate-300 font-bold">Carregando QR Code da Sala...</p>
        </div>
      </div>
    );
  }

  if (error || !sala) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="text-center bg-slate-800 p-8 rounded-2xl border border-slate-700 max-w-md w-full">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h1 className="text-xl font-bold text-white mb-2">Sala não encontrada</h1>
          <p className="text-slate-400 text-sm mb-6">{error || 'Não foi possível localizar as informações desta sala.'}</p>
          <button
            onClick={() => window.close()}
            className="px-6 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-sm font-bold"
          >
            Fechar Janela
          </button>
        </div>
      </div>
    );
  }

  const identificacaoSala = formatarIdentificacaoSala(sala.numero, sala.nome);

  return (
    <div className="min-h-screen bg-slate-900 py-10 px-4 sm:px-6 lg:px-8 print:bg-white print:p-0">
      <div className="max-w-xl mx-auto">
        {/* Cartaz Imprimível */}
        <div className="bg-white rounded-3xl shadow-2xl p-8 sm:p-10 border border-slate-200 text-center print:shadow-none print:border-2 print:border-black print:rounded-2xl">
          {/* Logo */}
          <div className="flex justify-center mb-6">
            <BrandLogo size="lg" theme="light" />
          </div>

          <div className="border-t-2 border-b-2 border-slate-200 py-4 mb-6">
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              {identificacaoSala}
            </h1>
            {sala.descricao && (
              <p className="text-slate-600 font-medium text-sm mt-1">{sala.descricao}</p>
            )}
          </div>

          {/* QR Code Container */}
          <div className="flex flex-col items-center justify-center my-6">
            <div className="p-5 bg-white rounded-2xl border-4 border-slate-900 shadow-md">
              <QRCodeSVG
                value={qrCodeUrl}
                size={240}
                level="H"
                includeMargin={true}
              />
            </div>
            <div className="mt-4 inline-block bg-indigo-50 border border-indigo-200 px-4 py-1.5 rounded-full">
              <p className="text-xs font-black text-indigo-900 uppercase tracking-wider">
                📲 Escaneie a câmera do celular para abrir chamado
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed mt-2">
            Aponte a câmera do seu celular para este QR Code para solicitar suporte técnico imediato nesta sala. Não é necessário cadastro.
          </p>

          {/* URL direta */}
          <div className="mt-6 pt-4 border-t border-slate-100 print:mt-4">
            <p className="text-[11px] text-slate-400 font-medium">Link de acesso:</p>
            <code className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-lg break-all inline-block mt-1">
              {qrCodeUrl}
            </code>
          </div>

          {/* Botões de Ação na Tela (ocultos na impressão) */}
          <div className="flex flex-col sm:flex-row justify-center gap-3 mt-8 print:hidden pt-4 border-t border-slate-100">
            <button
              onClick={handlePrint}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/25 transition flex items-center justify-center"
            >
              <span className="mr-2 text-base">🖨️</span> Imprimir Cartaz do QR Code
            </button>
            <button
              onClick={() => window.open(qrCodeUrl, '_blank')}
              className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-sm font-bold transition flex items-center justify-center"
            >
              <span className="mr-2 text-base">🔗</span> Testar Formulário
            </button>
          </div>
        </div>
      </div>

      {/* Estilos para impressão limpa em folha A4 */}
      <style>{`
        @media print {
          body {
            background: white !important;
            color: black !important;
          }
          .print\\:hidden {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default QRCodePage;