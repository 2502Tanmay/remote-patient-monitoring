import { Cpu } from 'lucide-react';
import { useSimulator } from '../../simulator/SimulatorContext';
import StatCard from '../../components/StatCard';
import SensorStatusBadges from '../../components/SensorStatusBadges';
import { timeAgo } from '../../utils/format';

export default function SimulatorDeviceStatus() {
  const { devices, deviceSummary } = useSimulator();

  return (
    <div>
      <div className="page-header">
        <div>
          <h2><Cpu size={18} style={{ verticalAlign: -3, marginRight: 6 }} />Device Status</h2>
          <div className="page-sub">Simulated wearable/sensor connectivity for every registered patient — turning devices on/off is managed from the Admin dashboard</div>
        </div>
      </div>

      {deviceSummary && (
        <div className="stat-grid">
          <StatCard label="Total Devices" value={deviceSummary.totalDevices} />
          <StatCard label="Offline Devices" value={deviceSummary.offlineDevices} accent="var(--critical)" />
          <StatCard label="Data Sent Today" value={deviceSummary.dataSentToday} />
        </div>
      )}

      <div className="card" style={{ marginTop: 12 }}>
        <table>
          <thead><tr><th>Device ID</th><th>Patient</th><th>Status</th><th>Active Sensors</th><th>Last Data Sent</th><th>Battery</th></tr></thead>
          <tbody>
            {devices.map(d => (
              <tr key={d.deviceId}>
                <td className="mono">{d.deviceId}</td>
                <td className="mono">{d.patientId}</td>
                <td><span className={d.status === 'ONLINE' ? 'pill pill-normal' : 'pill pill-critical'}>{d.status}</span></td>
                <td><SensorStatusBadges patientId={d.patientId} compact /></td>
                <td style={{ fontSize: 12, color: 'var(--text-dim)' }}>{timeAgo(d.lastDataSent)}</td>
                <td className="mono">{d.batteryLevel}%</td>
              </tr>
            ))}
            {devices.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 24 }}>No devices yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
        @media(max-width:850px){.stat-grid{grid-template-columns:1fr 1fr}}
      `}</style>
    </div>
  );
}
