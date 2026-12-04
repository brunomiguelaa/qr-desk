import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { useNotification } from './NotificationContext';
import { chamadoFirestoreService } from '../services/firestoreService';

const SocketContext = createContext();

export { SocketContext };

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket deve ser usado dentro de um SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [connected, setConnected] = useState(true);
  const [audioContext, setAudioContext] = useState(null);
  const [broadcastChannel, setBroadcastChannel] = useState(null);
  const { isAuthenticated } = useAuth();
  const { showNotification } = useNotification();
  const listenersRef = useRef({});
  const initialLoadDone = useRef(false);

  // Inicializar AudioContext para reproduzir bips de novos chamados
  const initializeAudio = useCallback(async () => {
    try {
      if (!audioContext) {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        setAudioContext(ctx);
      }
    } catch (error) {
      console.error('Erro ao inicializar áudio:', error);
    }
  }, [audioContext]);

  const playNotificationSound = useCallback(async (isUrgent = false) => {
    try {
      const ctx = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (isUrgent) {
        osc.frequency.setValueAtTime(880, ctx.currentTime); // Tom alto A5
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.4);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.4);
      } else {
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // Tom D5
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.25);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.25);
      }
    } catch (e) {
      console.warn('Não foi possível tocar som de notificação:', e);
    }
  }, [audioContext]);

  // Inicializar BroadcastChannel para sincronia entre abas (inclui Modo Demo)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.BroadcastChannel) {
      const channel = new BroadcastChannel('chamados_sync_channel');
      setBroadcastChannel(channel);

      const handleBroadcast = (event) => {
        const { type, data } = event.data || {};
        if (type === 'novoChamado' && data) {
          const isUrgent = data.prioridade === 'urgente';
          playNotificationSound(isUrgent);
          const salaNumero = data.sala_numero
            ? (String(data.sala_numero).toLowerCase().startsWith('sala') ? data.sala_numero : `Sala ${data.sala_numero}`)
            : 'Sala';
          showNotification({
            type: isUrgent ? 'warning' : 'info',
            title: isUrgent ? 'Chamado Urgente' : 'Novo Chamado',
            sala_numero: salaNumero,
            sala_nome: data.sala_nome || '',
            solicitante: data.solicitante && data.solicitante !== 'Não informado' ? data.solicitante : '',
            message: data.titulo || data.descricao || 'Chamado aberto na sala',
            duration: 8000
          });
        }
      };

      channel.addEventListener('message', handleBroadcast);
      return () => {
        channel.removeEventListener('message', handleBroadcast);
        channel.close();
      };
    }
  }, [playNotificationSound, showNotification]);

  // Emissor de eventos compatível com a interface do Socket.IO
  const emitEvent = useCallback((eventName, data) => {
    const handlers = listenersRef.current[eventName] || [];
    handlers.forEach(handler => {
      try {
        handler(data);
      } catch (err) {
        console.error(`Erro no handler do evento ${eventName}:`, err);
      }
    });
  }, []);

  // Listener nativo do Firestore em tempo real para sincronização (Serverless)
  useEffect(() => {
    // Escuta em tempo real apenas quando usuário estiver logado
    if (!isAuthenticated()) {
      initialLoadDone.current = false;
      return;
    }

    const unsubscribe = chamadoFirestoreService.ouvirChamados((chamados, docChanges) => {
      setConnected(true);

      // Na primeira carga, apenas armazena sem tocar alertas
      if (!initialLoadDone.current) {
        initialLoadDone.current = true;
        return;
      }

      if (docChanges && docChanges.length > 0) {
        docChanges.forEach(change => {
          const chamado = change.chamado || { id: change.doc.id, ...change.doc.data() };

          if (change.type === 'added') {
            const isUrgent = chamado.prioridade === 'urgente';
            playNotificationSound(isUrgent);

            const salaNumero = chamado.sala_numero ? (chamado.sala_numero.toLowerCase().startsWith('sala') ? chamado.sala_numero : `Sala ${chamado.sala_numero}`) : 'Sala';

            showNotification({
              type: isUrgent ? 'warning' : 'info',
              title: isUrgent ? 'Chamado Urgente' : 'Novo Chamado',
              sala_numero: salaNumero,
              sala_nome: chamado.sala_nome || '',
              solicitante: chamado.solicitante && chamado.solicitante !== 'Não informado' ? chamado.solicitante : '',
              message: chamado.titulo || chamado.descricao || 'Chamado aberto na sala',
              duration: 8000
            });

            emitEvent('novoChamado', chamado);
            if (isUrgent) emitEvent('chamadoUrgente', chamado);
          } else if (change.type === 'modified') {
            emitEvent('chamadoAtualizado', chamado);
          }
        });
      }
    });

    return () => unsubscribe();
  }, [isAuthenticated, playNotificationSound, showNotification, emitEvent]);

  // Objeto socket simulado para manter compatibilidade com componentes existentes
  const fakeSocket = {
    connected: true,
    on: (eventName, callback) => {
      if (!listenersRef.current[eventName]) {
        listenersRef.current[eventName] = [];
      }
      listenersRef.current[eventName].push(callback);
    },
    off: (eventName, callback) => {
      if (!listenersRef.current[eventName]) return;
      listenersRef.current[eventName] = listenersRef.current[eventName].filter(cb => cb !== callback);
    },
    emit: (eventName, data) => {
      emitEvent(eventName, data);
    }
  };

  const value = {
    socket: fakeSocket,
    connected,
    playNotificationSound,
    initializeAudio,
    broadcastChannel
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};