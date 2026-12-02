import { useState, useCallback } from 'react';
import { Cpu, Power, PowerOff } from 'lucide-react';
import { getDevices, getDeviceSummary, setDeviceStatus } from '../../api/client';
import usePolling from '../../hooks/usePolling';
import SensorStatusBadges from '../../components/SensorStatusBadges';
import StatCard from '../../components/StatCard';
import { timeAgo } from '../../utils/format';

export default function AdminDevices() {
  const [devices, setDevices] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [d, s] = await Promise.all([getDevices(), getDeviceSummary()]);
    setDevices(d);
    setSummary(s);
    setLoading(false);
  }, []);

  usePolling(load, 8000);

  const handleToggle = async (patientId, currentStatus) => {
    setTogglingId(patientId);
    setError('');
    const next = currentStatus === 'ONLINE' ? 'OFFLINE' : 'ONLINE';
    try {
      await setDeviceStatus(patientId, next);
      await load();
    } catch (err) {
      console.error('Unable to change device status', err);
      setError(err.response?.data?.message || 'Could not update device status.');
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) return <div>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2><Cpu size={18} style={{ verticalAlign: -3, marginRight: 6 }} />Devices</h2>
          <div className="page-sub">Turn whole devices — or individual sensors like Heart Rate or Blood Pressure — on/off. The assigned nurse is notified instantly.</div>
        </div>
      </div>

      {summary && (
        <div className="stat-grid">
          <StatCard label="Total Devices" value={summary.totalDevices} />
          <StatCard label="Active" value={summary.activeDevices} accent="var(--normal)" />
          <StatCard label="Offline" value={summary.offlineDevices} accent="var(--critical)" />
        </div>
      )}

      {error && <div className="card error-banner">⚠ {error}</div>}

      <div className="card">
        <table>
          <thead><tr><th>Device ID</th><th>Patient</th><th>Status</th><th>Sensors (click to toggle)</th><th>Last Data Sent</th><th>Battery</th><th></th></tr></thead>
          <tbody>
            {devices.map(d => (
              <tr key={d.deviceId}>
                <td className="mono">{d.deviceId}</td>
                <td className="mono">{d.patientId}</td>
                <td><span className={d.status === 'ONLINE' ? 'pill pill-normal' : 'pill pill-critical'}>{d.status}</span></td>
                <td><SensorStatusBadges patientId={d.patientId} compact editable={d.status === 'ONLINE'} /></td>
                <td style={{ fontSize: 12, color: 'var(--text-dim)' }}>{timeAgo(d.lastDataSent)}</td>
                <td className="mono">{d.batteryLevel}%</td>
                <td>
                  <button
                    className={'btn btn-sm ' + (d.status === 'ONLINE' ? 'btn-danger' : 'btn-primary')}
                    style={d.status !== 'ONLINE' ? { background: 'var(--normal)' } : undefined}
                    disabled={togglingId === d.patientId}
                    onClick={() => handleToggle(d.patientId, d.status)}
                  >
                    {togglingId === d.patientId
                      ? 'Updating…'
                      : d.status === 'ONLINE'
                        ? <><PowerOff size={13} style={{ verticalAlign: -2, marginRight: 4 }} />Turn Off</>
                        : <><Power size={13} style={{ verticalAlign: -2, marginRight: 4 }} />Turn On</>}
                  </button>
                </td>
              </tr>
            ))}
            {devices.length === 0 && (
              <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 24 }}>No devices yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 14px; }
        .error-banner { padding: 10px 14px; margin-bottom: 14px; background: var(--critical-bg); color: var(--critical); font-size: 12.5px; font-weight: 600; }
        @media(max-width:850px){.stat-grid{grid-template-columns:1fr 1fr}}
      `}</style>
    </div>
  );
}
