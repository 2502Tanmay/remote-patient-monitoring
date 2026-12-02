import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  getPatients, getSimulatorStatus, getDevices, getDeviceSummary, getMqttStatus,
} from '../api/client';
import { startWebSocket, stopWebSocket } from '../services/websocket';
import usePolling from '../hooks/usePolling';

const SimulatorContext = createContext(null);

export function SimulatorProvider({ children }) {
  const [patients, setPatients] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [status, setStatus] = useState('RUNNING');
  const [devices, setDevices] = useState([]);
  const [deviceSummary, setDeviceSummary] = useState(null);
  const [mqttStatus, setMqttStatus] = useState(null);
  const [webSocketStatus, setWebSocketStatus] = useState('CONNECTING');
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [latestAlert, setLatestAlert] = useState(null);
  const [latestVital, setLatestVital] = useState(null);
  const [logs, setLogs] = useState([]);
  const logIdRef = useRef(0);

  const pushLog = useCallback((message, level = 'info') => {
    logIdRef.current += 1;
    setLogs(prev => [
      { id: logIdRef.current, message, level, at: new Date() },
      ...prev,
    ].slice(0, 200));
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [p, s, d, ds, mqtt] = await Promise.all([
        getPatients(), getSimulatorStatus(), getDevices(), getDeviceSummary(), getMqttStatus(),
      ]);
      setPatients(p);
      setStatus(s.status);
      setDevices(d);
      setDeviceSummary(ds);
      setMqttStatus(mqtt);
      setSelectedId(prev => (prev || (p.length > 0 ? p[0].patientId : prev)));
    } catch (err) {
      console.error('[simulator] Refresh failed', err);
    }
  }, []);

  // WebSocket events drive refreshes; this slow poll only covers a dropped
  // socket, instead of the old 4-second loop competing with live updates.
  const refreshTimer = useRef(null);
  const scheduleRefresh = useCallback(() => {
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => refresh(), 800);
  }, [refresh]);

  usePolling(refresh, 30000);

  useEffect(() => {
    const cleanup = startWebSocket({
      onStatus: (value) => setWebSocketStatus(value),
      onVital: (vital) => {
        setLatestVital(vital);
        scheduleRefresh();
      },
      onAlert: (alert) => {
        setLatestAlert(alert);
        setLiveAlerts(prev => [alert, ...prev].slice(0, 50));
        pushLog(
          `LIVE ${alert.severity || 'ALERT'}: ${alert.message || alert.alertType} (${alert.patientId})`,
          String(alert.severity).toLowerCase() === 'critical' ? 'error' : 'warning'
        );
        scheduleRefresh();
      },
    });

    return () => {
      cleanup();
      clearTimeout(refreshTimer.current);
      stopWebSocket();
    };
  }, [pushLog, scheduleRefresh]);

  const value = {
    patients, selectedId, setSelectedId, status, devices, deviceSummary, mqttStatus,
    webSocketStatus, liveAlerts, latestAlert, latestVital,
    refresh, logs, pushLog,
  };

  return <SimulatorContext.Provider value={value}>{children}</SimulatorContext.Provider>;
}

export function useSimulator() {
  const ctx = useContext(SimulatorContext);
  if (!ctx) throw new Error('useSimulator must be used within a SimulatorProvider');
  return ctx;
}
