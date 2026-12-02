/**
 * Tiny STOMP client over the browser's native WebSocket.
 * This avoids adding another frontend dependency and works directly with
 * Spring Boot's /ws STOMP endpoint.
 */

import { getToken } from '../auth/AuthContext';

// Same-origin by default so the Vite proxy (see vite.config.js) can forward
// the socket to the backend. Override with VITE_WS_URL for a remote API.
const resolveWsUrl = () => {
  if (import.meta.env.VITE_WS_URL) return import.meta.env.VITE_WS_URL;
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
};

let socket = null;
let connected = false;
let subscriptions = new Map();
let subscriptionId = 0;
let reconnectTimer = null;
let manuallyClosed = false;
let listeners = { status: new Set(), vital: new Set(), alert: new Set() };
const recentlyDeliveredAlerts = new Map();

const parseFrame = (raw) => {
  const clean = raw.replace(/^\n+/, '');
  const separator = clean.indexOf('\n\n');
  if (separator < 0) return null;

  const headerText = clean.slice(0, separator);
  const body = clean.slice(separator + 2).replace(/\u0000$/, '');
  const lines = headerText.split('\n');
  const command = lines.shift();
  const headers = {};

  for (const line of lines) {
    const index = line.indexOf(':');
    if (index > -1) headers[line.slice(0, index)] = line.slice(index + 1);
  }

  return { command, headers, body };
};

const sendFrame = (command, headers = {}, body = '') => {
  if (!socket || socket.readyState !== WebSocket.OPEN) return;
  let frame = command + '\n';
  Object.entries(headers).forEach(([key, value]) => {
    frame += `${key}:${value}\n`;
  });
  frame += `\n${body}\u0000`;
  socket.send(frame);
};

const notify = (type, value) => {
  listeners[type]?.forEach((fn) => {
    try { fn(value); } catch (e) { console.error('[websocket] listener error', e); }
  });
};

const subscribe = (destination, callback) => {
  const id = `sub-${++subscriptionId}`;
  subscriptions.set(id, { destination, callback });

  if (connected) {
    sendFrame('SUBSCRIBE', { id, destination, ack: 'auto' });
  }

  return () => {
    subscriptions.delete(id);
    if (connected) sendFrame('UNSUBSCRIBE', { id });
  };
};

const subscribeAll = () => {
  subscriptions.forEach((subscription, id) => {
    sendFrame('SUBSCRIBE', {
      id,
      destination: subscription.destination,
      ack: 'auto',
    });
  });
};

const connect = () => {
  if (manuallyClosed) return;
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return;

  const token = getToken();
  if (!token) {
    // Nothing to authenticate with yet - wait for login instead of opening a
    // socket the backend will reject.
    notify('status', 'UNAUTHORIZED');
    return;
  }

  notify('status', 'CONNECTING');
  socket = new WebSocket(resolveWsUrl());

  socket.onopen = () => {
    sendFrame('CONNECT', {
      'accept-version': '1.2,1.1,1.0',
      'heart-beat': '0,0',
      // The backend's StompAuthChannelInterceptor requires this on CONNECT.
      Authorization: `Bearer ${token}`,
    });
  };

  socket.onmessage = (event) => {
    const frame = parseFrame(event.data);
    if (!frame) return;

    if (frame.command === 'CONNECTED') {
      connected = true;
      notify('status', 'CONNECTED');
      subscribeAll();
      return;
    }

    if (frame.command === 'MESSAGE') {
      try {
        const payload = JSON.parse(frame.body);
        const destination = frame.headers.destination || '';

        // Dispatch to subscriptions first (used for patient-specific streams).
        subscriptions.forEach((subscription) => {
          if (subscription.destination === destination) {
            subscription.callback?.(payload);
          }
        });

        if (destination.startsWith('/topic/alerts')) {
          const key = payload.id != null
            ? `id:${payload.id}`
            : `fallback:${payload.patientId}|${payload.alertType}|${payload.createdAt}|${payload.message}`;
          const now = Date.now();
          const last = recentlyDeliveredAlerts.get(key);
          if (!last || now - last > 3000) {
            recentlyDeliveredAlerts.set(key, now);
            notify('alert', payload);
          }
          // Prevent the map from growing forever.
          recentlyDeliveredAlerts.forEach((time, itemKey) => {
            if (now - time > 30000) recentlyDeliveredAlerts.delete(itemKey);
          });
        }
        if (destination.startsWith('/topic/vitals/')) notify('vital', payload);
      } catch (e) {
        console.error('[websocket] Invalid JSON message', e);
      }
      return;
    }

    if (frame.command === 'ERROR') {
      console.error('[websocket] STOMP ERROR:', frame.body);
    }
  };

  socket.onerror = (event) => {
    console.error('[websocket] connection error', event);
    notify('status', 'ERROR');
  };

  socket.onclose = () => {
    connected = false;
    notify('status', 'DISCONNECTED');
    socket = null;

    if (!manuallyClosed) {
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connect, 3000);
    }
  };
};

export const startWebSocket = ({ onStatus, onVital, onAlert } = {}) => {
  manuallyClosed = false;
  if (onStatus) listeners.status.add(onStatus);
  if (onVital) listeners.vital.add(onVital);
  if (onAlert) listeners.alert.add(onAlert);

  // Keep one global alert subscription on the shared WebSocket. Multiple
  // React screens can register listeners without opening multiple sockets.
  if (![...subscriptions.values()].some(s => s.destination === '/topic/alerts')) {
    subscribe('/topic/alerts', () => {});
  }
  connect();

  if (connected) notify('status', 'CONNECTED');
  else if (socket?.readyState === WebSocket.CONNECTING) notify('status', 'CONNECTING');

  return () => {
    if (onStatus) listeners.status.delete(onStatus);
    if (onVital) listeners.vital.delete(onVital);
    if (onAlert) listeners.alert.delete(onAlert);
  };
};

export const subscribeToPatientVitals = (patientId, callback) =>
  subscribe(`/topic/vitals/${patientId}`, callback);

export const subscribeToPatientAlerts = (patientId, callback) =>
  subscribe(`/topic/alerts/${patientId}`, callback);

export const stopWebSocket = () => {
  manuallyClosed = true;
  clearTimeout(reconnectTimer);
  reconnectTimer = null;
  subscriptions.clear();
  if (socket?.readyState === WebSocket.OPEN) sendFrame('DISCONNECT', { receipt: 'disconnect-1' });
  socket?.close();
  socket = null;
  connected = false;
};

export const isWebSocketConnected = () => connected;
