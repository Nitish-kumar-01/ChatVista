import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());

  const userId = user?._id;
  const userToken = user?.token;

  useEffect(() => {
    // Only connect socket when user is logged in
    if (!userId) return;

    const rawSocketUrl = import.meta.env.VITE_SOCKET_URL?.trim().replace(/\/+$/, '');
    const derivedFromApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '').replace(/\/api$/, '');
    const socketUrl =
      rawSocketUrl ||
      derivedFromApiUrl ||
      (import.meta.env.PROD ? window.location.origin : 'http://localhost:5000');
    const newSocket = io(socketUrl, {
      withCredentials: true,
      auth: {
        token: userToken,
      },
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      console.log('Socket connected successfully:', newSocket.id);
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Socket disconnected');
      setConnected(false);
    });

    // Initial list of online users from server
    newSocket.on('online_users', (userIds) => {
      setOnlineUserIds(new Set(userIds.map((id) => id.toString())));
    });

    // Real-time presence change event
    newSocket.on('user_status_change', ({ userId, isOnline }) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        if (isOnline) {
          next.add(userId.toString());
        } else {
          next.delete(userId.toString());
        }
        return next;
      });
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connect error:', err.message);
      setConnected(false);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [userId, userToken]);

  const activeSocket = userId ? socket : null;
  const activeConnected = userId ? connected : false;
  const activeOnlineUserIds = useMemo(
    () => (userId ? onlineUserIds : new Set()),
    [userId, onlineUserIds]
  );

  // Helper function to check if a user is online
  const isUserOnline = useCallback(
    (targetUserId) => {
      if (!targetUserId) return false;
      return activeOnlineUserIds.has(targetUserId.toString());
    },
    [activeOnlineUserIds]
  );

  return (
    <SocketContext.Provider
      value={{
        socket: activeSocket,
        connected: activeConnected,
        onlineUserIds: activeOnlineUserIds,
        isUserOnline,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
