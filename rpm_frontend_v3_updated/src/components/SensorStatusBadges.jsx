import { useCallback, useState } from 'react';
import { HeartPulse, Activity, Wind, Thermometer, Gauge, Droplet } from 'lucide-react';
import { getPatientSensorStatus, setSensorStatus } from '../api/client';
import usePolling from '../hooks/usePolling';

const ICONS = {
  heartRate: HeartPulse,
  bloodPressure: Activity,
  oxygenLevel: Wind,
  temperature: Thermometer,
  respiratoryRate: Gauge,
  bloodGlucose: Droplet,
};

/**
 * Shows each vital-sign sensor as a small chip. By default it's read-only
 * (used on Doctor/Nurse/Simulator pages, just for visibility). Pass
 * `editable` to make each chip clickable to turn that specific sensor on/off
 * - this is only meant to be used on the Admin Devices page; every other
 * page should leave this prop off so device control stays admin-only.
 */
export default function SensorStatusBadges({ patientId, refreshMs = 8000, compact = false, editable = false }) {
  const [sensors, setSensors] = useState(null);
  const [togglingKey, setTogglingKey] = useState(null);

  // One fetch per interval per badge, and none at all while the tab is hidden.
  const load = useCallback(() => {
    if (!patientId) return;
    getPatientSensorStatus(patientId).then(d => setSensors(d)).catch(() => {});
  }, [patientId]);

  usePolling(load, refreshMs);

  if (!sensors) return null;

  const handleToggle = async (s) => {
    if (!editable || togglingKey) return;
    setTogglingKey(s.key);
    try {
      const wasDisabledByAdmin = s.disabledByAdmin;
      await setSensorStatus(patientId, s.key, wasDisabledByAdmin); // flip: if currently disabled, enable it, and vice versa
      await load();
    } catch (err) {
      console.error('Unable to toggle sensor', err);
      alert(err.response?.data?.message || 'Could not update sensor status.');
    } finally {
      setTogglingKey(null);
    }
  };

  return (
    <div className={'sensor-badges' + (compact ? ' compact' : '')}>
      {sensors.map(s => {
        const Icon = ICONS[s.key] || Activity;
        const label = editable
          ? `${s.label}: click to ${s.active ? 'turn off' : 'turn on'}`
          : `${s.label}: ${s.active ? (s.value != null ? `${s.value}${s.unit ? ' ' + s.unit : ''}` : 'Active') : 'No recent data'}`;
        return (
          <span key={s.key}
            className={'sensor-chip' + (s.active ? ' active' : ' inactive') + (editable ? ' editable' : '') + (togglingKey === s.key ? ' toggling' : '')}
            title={label}
            role={editable ? 'button' : undefined}
            onClick={() => handleToggle(s)}>
            <Icon size={compact ? 11 : 12} />
            {!compact && <span>{s.label}</span>}
            <span className="sensor-dot" />
          </span>
        );
      })}

      <style>{`
        .sensor-badges { display: flex; flex-wrap: wrap; gap: 6px; }
        .sensor-chip {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 4px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
          border: 1px solid var(--border); color: var(--text-muted); background: var(--surface);
        }
        .sensor-badges.compact .sensor-chip { padding: 4px 6px; }
        .sensor-chip.active { color: var(--normal); border-color: var(--normal); background: var(--normal-bg); }
        .sensor-chip.inactive { color: var(--text-dim); opacity: 0.6; }
        .sensor-chip.editable { cursor: pointer; }
        .sensor-chip.editable:hover { filter: brightness(0.95); box-shadow: 0 0 0 2px var(--admin, var(--border)) inset; }
        .sensor-chip.toggling { opacity: 0.5; cursor: wait; }
        .sensor-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
      `}</style>
    </div>
  );
}
