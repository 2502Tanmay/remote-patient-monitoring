import { useEffect, useState } from 'react';
import { AlertTriangle, BellRing, X } from 'lucide-react';
import { startWebSocket } from '../services/websocket';

export default function GlobalLiveAlertToast() {
  const [alert, setAlert] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const cleanup = startWebSocket({ onAlert: (next) => {
      setAlert(next);
      setVisible(true);
    }});
    return cleanup;
  }, []);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setVisible(false), 9000);
    return () => clearTimeout(timer);
  }, [visible, alert]);

  if (!visible || !alert) return null;

  const severity = String(alert.severity || 'INFO').toUpperCase();
  const critical = severity === 'CRITICAL';

  return (
    <div className={`global-live-alert ${critical ? 'critical' : 'warning'}`} role="alert">
      <div className="global-live-alert-icon">
        {critical ? <BellRing size={20} /> : <AlertTriangle size={20} />}
      </div>
      <div className="global-live-alert-content">
        <div className="global-live-alert-title">
          {critical ? 'CRITICAL ALERT' : `${severity} ALERT`}
          <span>LIVE</span>
        </div>
        <div className="global-live-alert-message">{alert.message || alert.alertType}</div>
        <div className="global-live-alert-meta">Patient: {alert.patientId || 'Unknown'}</div>
      </div>
      <button className="global-live-alert-close" onClick={() => setVisible(false)} aria-label="Dismiss alert">
        <X size={16} />
      </button>
      <style>{`
        .global-live-alert { position: fixed; top: 76px; right: 24px; z-index: 99999; width: min(390px, calc(100vw - 32px)); display: flex; align-items: flex-start; gap: 12px; padding: 14px; border: 1px solid var(--border); border-left: 5px solid var(--warning); border-radius: 12px; background: var(--surface); box-shadow: 0 14px 40px rgba(0,0,0,.20); animation: globalLiveAlertIn .35s ease both; }
        .global-live-alert.critical { border-left-color: var(--critical); }
        .global-live-alert-icon { flex: none; width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--warning-bg); color: var(--warning); }
        .global-live-alert.critical .global-live-alert-icon { background: var(--critical-bg); color: var(--critical); }
        .global-live-alert-content { min-width: 0; flex: 1; }
        .global-live-alert-title { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 800; letter-spacing: .04em; }
        .global-live-alert-title span { font-size: 9px; padding: 3px 6px; border-radius: 999px; background: var(--warning-bg); color: var(--warning); }
        .global-live-alert.critical .global-live-alert-title span { background: var(--critical-bg); color: var(--critical); }
        .global-live-alert-message { margin-top: 5px; font-size: 12.5px; line-height: 1.4; color: var(--text); }
        .global-live-alert-meta { margin-top: 5px; font-size: 10.5px; color: var(--text-muted); }
        .global-live-alert-close { border: 0; background: transparent; color: var(--text-muted); padding: 3px; cursor: pointer; }
        @keyframes globalLiveAlertIn { from { opacity: 0; transform: translateY(-12px) scale(.98); } to { opacity: 1; transform: none; } }
      `}</style>
    </div>
  );
}
