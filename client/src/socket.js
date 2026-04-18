import { io } from 'socket.io-client';

let socket = null;

export function getSocket() {
  return socket;
}

export function connectSocket(token) {
  if (socket) {
    socket.disconnect();
  }
  // In production the frontend is served from the same origin as the server.
  // In development, the server runs on port 3001.
  const serverUrl = import.meta.env.PROD
    ? window.location.origin
    : 'http://localhost:3001';

  socket = io(serverUrl, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
