import { useState, useCallback } from 'react';
import {
  getReminderSummary, getUpcomingReminders, getMissedReminders, getPendingReminders, completeReminder,
} from '../../api/client';
import usePolling from '../../hooks/usePolling';
import { formatDateTime } from '../../utils/format';
import StatCard from '../../components/StatCard';

export default function NurseMedications() {
  const [summary, setSummary] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [missed, setMissed] = useState([]);
  const [pending, setPending] = useState([]);

  const load = useCallback(async () => {
    const [s, u, m, p] = await Promise.all([
      getReminderSummary(), getUpcomingReminders(), getMissedReminders(), getPendingReminders(),
    ]);
    setSummary(s); setUpcoming(u); setMissed(m); setPending(p);
  }, []);

  usePolling(load, 8000);

  const handleComplete = async (id) => {
    await completeReminder(id);
    load();
  };

  if (!summary) return <div>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Medication Tracking</h2>
          <div className="page-sub">Today's medications and follow-ups</div>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard label="Today's Medications" value={summary.today} />
        <StatCard label="Upcoming" value={summary.upcoming} accent="var(--info)" />
        <StatCard label="Completed" value={summary.completed} accent="var(--normal)" />
        <StatCard label="Missed" value={summary.missed} accent="var(--critical)" />
      </div>

      <div className="med-grid">
        <div className="card">
          <h4 style={{ padding: '14px 16px 0' }}>Upcoming Medications</h4>
          <table>
            <thead><tr><th>Time</th><th>Patient</th><th>Medication</th><th></th></tr></thead>
            <tbody>
              {upcoming.map(r => (
                <tr key={r.id}>
                  <td style={{ fontSize: 12.5 }}>{formatDateTime(r.reminderTime)}</td>
                  <td className="mono">{r.patientId}</td>
                  <td>{r.medicationName}</td>
                  <td><button className="btn btn-sm" onClick={() => handleComplete(r.id)}>Mark Done</button></td>
                </tr>
              ))}
              {upcoming.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 20 }}>Nothing upcoming.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h4 style={{ padding: '14px 16px 0', color: 'var(--critical)' }}>Missed Medications</h4>
          <table>
            <thead><tr><th>Time</th><th>Patient</th><th>Medication</th><th></th></tr></thead>
            <tbody>
              {missed.map(r => (
                <tr key={r.id}>
                  <td style={{ fontSize: 12.5 }}>{formatDateTime(r.reminderTime)}</td>
                  <td className="mono">{r.patientId}</td>
                  <td>{r.medicationName}</td>
                  <td><button className="btn btn-sm" onClick={() => handleComplete(r.id)}>Mark Given</button></td>
                </tr>
              ))}
              {missed.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 20 }}>No missed doses.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
        .med-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
      `}</style>
    </div>
  );
}
