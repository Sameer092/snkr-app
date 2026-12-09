import { io } from 'socket.io-client';
import { API_BASE_URL } from '../config/constant';
import { getAccessToken } from './tokenStorage';
import api from './api';

// Live order updates. One connection per signed-in session; screens subscribe with
// onOrderUpdate() and reload when an event arrives.

const SOCKET_URL = API_BASE_URL.replace(/\/api$/, '');

let socket = null;
const listeners = new Set();
const followed = new Set();

const emitToListeners = (event) => listeners.forEach((fn) => { try { fn(event); } catch (e) { /* a broken listener must not stop the others */ } });

const connectSocket = () => {
  if (socket) return socket;

  socket = io(SOCKET_URL, {
    transports: ['websocket'],
    // Read the token on every (re)connect, so a refreshed token is picked up.
    auth: (cb) => { getAccessToken().then((token) => cb({ token })).catch(() => cb({})); },
    reconnectionDelay: 2000,
    reconnectionDelayMax: 30000,
  });

  socket.on('connect', () => {
    // Rooms are lost on reconnect; join the followed orders again.
    followed.forEach((orderId) => socket.emit('join:order', orderId));
  });

  socket.on('connect_error', (err) => {
    // The access token lives 15 minutes. Any authenticated request renews it through the
    // API client, and the next automatic reconnect then succeeds.
    if (err?.message === 'Invalid token') api.get('/auth/me').catch(() => {});
  });

  socket.on('order:updated', (event) => emitToListeners(event));
  socket.on('order:status', (event) => emitToListeners({ ...event, fromRoom: true }));

  return socket;
};

const disconnectSocket = () => {
  followed.clear();
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
};

// Returns a function that removes the listener.
const onOrderUpdate = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

const followOrder = (orderId) => {
  followed.add(orderId);
  if (socket?.connected) socket.emit('join:order', orderId);
  return () => {
    followed.delete(orderId);
    if (socket?.connected) socket.emit('leave:order', orderId);
  };
};

export { connectSocket, disconnectSocket, onOrderUpdate, followOrder };
