import { io } from 'socket.io-client';
import { API_ORIGIN } from './api';

let socket = null;

export const getSocket = () => {
  if (!socket) {
    socket = io(API_ORIGIN, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
      auth: (cb) => {
        cb({ token: localStorage.getItem('civicfix_token') || '' });
      },
      autoConnect: false
    });

    socket.on('connect', () => {
      console.log('[SocketClient] Connected with ID:', socket.id);
    });

    socket.on('connect_error', (err) => {
      console.warn('[SocketClient Connection Warning]', err.message);
    });
  }
  return socket;
};

export const connectSocket = () => {
  const s = getSocket();
  if (!s.connected) {
    s.connect();
  }
  return s;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
