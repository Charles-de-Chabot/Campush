import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { getLocalUserPreferences, playNotificationFeedback } from '../utils/campusGeo';
import { resolveBackendHostUrl } from '../services/api';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [radarUsers, setRadarUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!token || !user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const socketUrl = resolveBackendHostUrl(
      import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'
    );
    const newSocket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    newSocket.on('radar:users', (usersList) => {
      setRadarUsers(usersList || []);
    });

    newSocket.on('notif:received', (notif) => {
      const prefs = getLocalUserPreferences();
      if (prefs?.notifications?.pushEnabled !== false) {
        setNotifications((prev) => [notif, ...prev]);
        playNotificationFeedback();

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification('Campush • L’IDEM', {
              body: notif.descriptif || 'Nouvelle alerte sur le campus',
            });
          } catch (e) {
            // Ignore
          }
        }
      }
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [token, user?._id]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        radarUsers,
        notifications,
        setNotifications,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);

