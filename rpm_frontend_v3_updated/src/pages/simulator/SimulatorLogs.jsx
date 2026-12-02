import { ScrollText } from 'lucide-react';
import { useSimulator } from '../../simulator/SimulatorContext';

export default function SimulatorLogs() {
  const { logs } = useSimulator();

  return (
    <div>
      <div className="page-header">
        <div>
          <h2><ScrollText size={18} style={{ verticalAlign: -3, marginRight: 6 }} />Logs</h2>
          <div className="page-sub">Everything sent from this simulator session, most recent first</div>
        </div>
      </div>

      <div className="card log-card">
        {logs.length === 0 && (
          <div className="empty-note">
            No activity yet — actions from Generate Vitals, Auto Simulation, Emergency Events and Device Status
            will show up here as you use them.
          </div>
        )}
        {logs.map(l => (
          <div key={l.id} className={`log-row log-${l.level}`}>
            <span className="log-time">{l.at.toLocaleTimeString()}</span>
            <span className="log-msg">{l.message}</span>
          </div>
        ))}
      </div>

      <style>{`
        .log-card { padding: 8px 0; max-height: 640px; overflow-y: auto; }
        .log-row {
          display: flex; gap: 14px; padding: 10px 18px;
          border-bottom: 1px solid var(--border); font-size: 12.5px;
        }
        .log-row:last-child { border-bottom: none; }
        .log-time { color: var(--text-dim); font-family: monospace; flex-shrink: 0; width: 90px; }
        .log-msg { flex: 1; }
        .log-warning .log-msg { color: var(--warning); font-weight: 600; }
        .empty-note { color: var(--text-muted); font-size: 13px; padding: 30px; text-align: center; }
      `}</style>
    </div>
  );
}
