import { Wifi, WifiOff, Play, Pause, Radio } from 'lucide-react';
import { useSimulator } from '../simulator/SimulatorContext';
import { pauseSimulator, resumeSimulator } from '../api/client';

export default function SimTopBar() {
  const { status, mqttStatus, webSocketStatus, refresh, pushLog } = useSimulator();

  const handlePause = async () => { await pauseSimulator(); pushLog('Simulation paused'); refresh(); };
  const handleResume = async () => { await resumeSimulator(); pushLog('Simulation resumed'); refresh(); };

  return (
    <div className="sim-topbar">
      <div className={'mqtt-badge ' + (mqttStatus?.connected ? 'mqtt-on' : 'mqtt-off')}>
        {mqttStatus?.connected ? <Wifi size={13} /> : <WifiOff size={13} />}
        {mqttStatus == null
          ? 'MQTT: checking…'
          : mqttStatus.connected
            ? `MQTT: connected (${mqttStatus.host})`
            : mqttStatus.configured
              ? 'MQTT: configured, not connected'
              : 'MQTT: not configured — saving directly'}
      </div>
      <div className={'mqtt-badge ' + (webSocketStatus === 'CONNECTED' ? 'mqtt-on' : 'mqtt-off')}>
        {webSocketStatus === 'CONNECTED' ? <Radio size={13} /> : <WifiOff size={13} />}
        WebSocket: {webSocketStatus === 'CONNECTED' ? 'connected' : webSocketStatus.toLowerCase()}
      </div>
      <div className="sim-status-badge">
        <span className={'dot ' + status.toLowerCase()} />
        Simulation Status: {status}
        {status === 'RUNNING'
          ? <button className="btn btn-warning btn-sm" onClick={handlePause}><Pause size={12} /> Pause</button>
          : <button className="btn btn-sm" style={{ background: 'var(--normal)', color: '#fff' }} onClick={handleResume}><Play size={12} /> Resume</button>}
      </div>

      <style>{`
        .sim-topbar { display: flex; justify-content: flex-end; gap: 10px; margin-bottom: 18px; flex-wrap: wrap; }
        .mqtt-badge {
          display: flex; align-items: center; gap: 8px;
          font-size: 12.5px; font-weight: 600;
          border-radius: 8px; padding: 8px 14px; border: 1px solid var(--border);
        }
        .mqtt-on { background: var(--normal-bg); color: var(--normal); }
        .mqtt-off { background: var(--surface); color: var(--text-muted); }
        .sim-status-badge {
          display: flex; align-items: center; gap: 10px;
          font-size: 13px; font-weight: 600; color: var(--text);
          background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 8px 14px;
        }
        .sim-status-badge button { display: flex; align-items: center; gap: 4px; }
        .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
        .dot.running { background: var(--normal); }
        .dot.paused { background: var(--warning); }
        .dot.stopped { background: var(--critical); }
      `}</style>
    </div>
  );
}
