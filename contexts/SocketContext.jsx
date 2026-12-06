'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { getAuthToken, getSocketBaseUrl } from '../lib/api';

const SocketContext = createContext({ socket: null, connected: false, latestNotification: null });

export function SocketProvider({ children }) {
  const { user, setUnreadNotifications } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [latestNotification, setLatestNotification] = useState(null);

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      setConnected(false);
      return;
    }

    const baseUrl = getSocketBaseUrl();
    const token = getAuthToken();
    const client = io(baseUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      auth: token ? { token } : {},
    });

    client.on('connect', () => setConnected(true));
    client.on('disconnect', () => setConnected(false));
    client.on('notification:new', (notif) => {
      setLatestNotification(notif);
      setUnreadNotifications((prev) => prev + 1);
    });

    setSocket(client);

    return () => {
      client.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [user?.id]);

  return (
    <SocketContext.Provider value={{ socket, connected, latestNotification }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
