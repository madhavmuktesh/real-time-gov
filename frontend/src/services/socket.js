import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_URL } from './api';

// One shared connection for the whole app, created lazily on first use.
let socket;
export const getSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 10000,
    });
  }
  return socket;
};

/**
 * Subscribe to live officer status changes for one office, and optionally to
 * citizens' "not at desk" reports ({ officerId, count, lastAt }).
 * Returns the connection state so the UI can show a "Live" indicator.
 */
export const useOfficeLive = (officeId, onStatus, onReports) => {
  const [connected, setConnected] = useState(() => Boolean(socket?.connected));
  // Always invoke the latest handler so callers can read fresh state
  const handlerRef = useRef(onStatus);
  const reportsRef = useRef(onReports);
  useEffect(() => {
    handlerRef.current = onStatus;
    reportsRef.current = onReports;
  });

  useEffect(() => {
    if (!officeId) return undefined;
    const s = getSocket();

    const join = () => {
      setConnected(true);
      s.emit('office:join', officeId);
    };
    const drop = () => setConnected(false);
    const handle = (payload) => {
      if (payload.officeId === officeId) handlerRef.current?.(payload);
    };
    const handleReports = (payload) => {
      if (payload.officeId === officeId) reportsRef.current?.(payload);
    };

    if (s.connected) join();
    s.on('connect', join); // Re-join after reconnects
    s.on('disconnect', drop);
    s.on('officer:status', handle);
    s.on('officer:reports', handleReports);

    return () => {
      s.emit('office:leave', officeId);
      s.off('connect', join);
      s.off('disconnect', drop);
      s.off('officer:status', handle);
      s.off('officer:reports', handleReports);
    };
  }, [officeId]);

  return connected;
};
