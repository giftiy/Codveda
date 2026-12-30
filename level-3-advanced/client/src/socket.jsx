import { createContext, use, useEffect, useEffectEvent, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './auth.jsx';

const SocketContext = createContext(null);
export const useSocket = () => use(SocketContext);

/** Keeps one connection open while a user is logged in. */
export function SocketProvider({ children }) {
  const { user, refresh } = useAuth();
  const userId = user?.id;
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!userId) return undefined;
    const connection = io();
    // The library does not reconnect by itself when the server closes the connection.
    connection.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') connection.connect();
    });
    // The session ended, for example because the password was changed on another device.
    connection.on('connect_error', (error) => {
      if (error.message === 'Please log in') refresh();
    });
    setSocket(connection);
    return () => {
      connection.disconnect();
      setSocket(null);
    };
  }, [userId, refresh]);

  return <SocketContext value={socket}>{children}</SocketContext>;
}

/** Calls the handler for each event, and stops when the component unmounts. */
export function useSocketEvent(event, handler) {
  const socket = useSocket();
  const onEvent = useEffectEvent(handler);
  useEffect(() => {
    if (!socket) return undefined;
    const listener = (payload) => onEvent(payload);
    socket.on(event, listener);
    return () => socket.off(event, listener);
  }, [socket, event]);
}
