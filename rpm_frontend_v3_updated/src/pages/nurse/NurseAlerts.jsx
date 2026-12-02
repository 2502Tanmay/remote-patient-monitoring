import { useState, useCallback } from 'react';
import { getAllAlerts, acknowledgeAlert } from '../../api/client';
import usePolling from '../../hooks/usePolling';
import { severityPillClass, alertTypeLabel, formatDateTime } from '../../utils/format';

export default function NurseAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [severity, setSeverity] = useState('All');
  const [status, setStatus] = useState('All');

  const load = useCallback(async () => {
    const params = {};
    if (severity !== 'All') params.severity = severity;
    if (status !== 'All') params.status = status;
    const data = await getAllAlerts(params);
    setAlerts(data);
  }, [severity, status]);

  usePolling(load, 5000);

  const handleAck = async (id) => {
    await acknowledgeAlert(id);
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Alert Monitor</h2>
          <div className="page-sub">{alerts.length} alerts</div>
        </div>
        <div className="filters">
          <select value={severity} onChange={e => setSeverity(e.target.value)}>
            <option>All</option><option>CRITICAL</option><option>WARNING</option><option>INFO</option>
          </select>
          <select value={status} onChange={e => setStatus(e.target.value)}>
            <option>All</option><option>New</option><option>Acknowledged</option>
          </select>
        </div>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>Time</th><th>Patient</th><th>Alert Type</th><th>Severity</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {alerts.map(a => (
              <tr key={a.id}>
                <td style={{ fontSize: 12.5 }}>{formatDateTime(a.createdAt)}</td>
                <td className="mono">{a.patientId}</td>
                <td>{alertTypeLabel(a.alertType)}</td>
                <td><span className={severityPillClass(a.severity)}>{a.severity}</span></td>
                <td>
                  {a.acknowledged
                    ? <span className="pill pill-normal">Acknowledged</span>
                    : <span className="pill pill-warning">New</span>}
                </td>
                <td>
                  {!a.acknowledged && (
                    <button className="btn btn-sm" onClick={() => handleAck(a.id)}>Acknowledge</button>
                  )}
                </td>
              </tr>
            ))}
            {alerts.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 30 }}>No alerts match.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .filters { display: flex; gap: 8px; }
        .filters select { padding: 7px 10px; border: 1px solid var(--border); border-radius: 6px; font-size: 12.5px; }
      `}</style>
    </div>
  );
}
