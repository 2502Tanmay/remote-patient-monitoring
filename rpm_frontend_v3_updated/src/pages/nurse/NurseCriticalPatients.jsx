import { useState, useCallback } from 'react';
import { Heart, Activity, Thermometer, Droplet, AlertTriangle } from 'lucide-react';
import { getPatientCards } from '../../api/client';
import usePolling from '../../hooks/usePolling';
import PatientAvatar from '../../components/PatientAvatar';
import { timeAgo } from '../../utils/format';

export default function NurseCriticalPatients() {
  const [patients, setPatients] = useState([]);

  const load = useCallback(async () => {
    const data = await getPatientCards();
    setPatients(data.filter(p => p.healthStatus === 'Critical'));
  }, []);

  usePolling(load, 4000);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2><AlertTriangle size={18} style={{ verticalAlign: -3, marginRight: 6, color: 'var(--critical)' }} />Critical Patients</h2>
          <div className="page-sub">{patients.length} patient{patients.length === 1 ? '' : 's'} currently critical</div>
        </div>
      </div>

      <div className="crit-grid">
        {patients.map(p => {
          const v = p.latestVitals || {};
          return (
            <div key={p.patientId} className="crit-card">
              <div className="crit-top">
                <PatientAvatar name={p.patientName} size={42} />
                <div className="crit-name-block">
                  <div className="crit-name">{p.patientName}</div>
                  <div className="crit-sub">{p.patientId} · Bed {p.bedNumber || '—'}</div>
                </div>
                <span className="pill pill-critical">Critical</span>
              </div>
              <div className="crit-vitals">
                <div><Heart size={13} /> {v.heartRate ?? '—'} BPM</div>
                <div><Activity size={13} /> {v.bloodPressure ?? '—'} mmHg</div>
                <div><Thermometer size={13} /> {v.temperature ?? '—'}°F</div>
                <div><Droplet size={13} /> {v.oxygenLevel ?? '—'}% SpO2</div>
              </div>
              <div className="crit-time">Last reading {v.recordedAt ? timeAgo(v.recordedAt) : '—'}</div>
            </div>
          );
        })}
        {patients.length === 0 && (
          <div className="card empty-note">No critical patients right now — nice and quiet.</div>
        )}
      </div>

      <style>{`
        .crit-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
        .crit-card {
          background: var(--surface); border: 1px solid var(--critical); border-top: 3px solid var(--critical);
          border-radius: 12px; padding: 16px; animation: fadeUp .4s ease both;
        }
        .crit-top { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
        .crit-name-block { flex: 1; min-width: 0; }
        .crit-name { font-size: 14px; font-weight: 700; }
        .crit-sub { font-size: 11px; color: var(--text-muted); }
        .crit-vitals { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12.5px; color: var(--text); margin-bottom: 8px; }
        .crit-vitals div { display: flex; align-items: center; gap: 5px; }
        .crit-time { font-size: 11px; color: var(--text-dim); }
        .empty-note { grid-column: 1 / -1; text-align: center; color: var(--text-muted); padding: 40px; }
      `}</style>
    </div>
  );
}
