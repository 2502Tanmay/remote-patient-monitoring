import { useState, useCallback } from 'react';
import { LayoutDashboard } from 'lucide-react';
import { getUserSummary, getDoctors, getNurses } from '../../api/client';
import usePolling from '../../hooks/usePolling';
import StatCard from '../../components/StatCard';
import { Link } from 'react-router-dom';

export default function AdminOverview() {
  const [summary, setSummary] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [s, d, n] = await Promise.all([getUserSummary(), getDoctors(), getNurses()]);
    setSummary(s);
    setDoctors(d);
    setNurses(n);
    setLoading(false);
  }, []);

  usePolling(load, 10000);

  if (loading) return <div>Loading…</div>;

  const unassigned = nurses.filter(n => !n.assignedDoctor);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2><LayoutDashboard size={18} style={{ verticalAlign: -3, marginRight: 6 }} />Admin Overview</h2>
          <div className="page-sub">Doctor &amp; nurse account management</div>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard label="Total Doctors" value={summary.totalDoctors} accent="var(--admin)" />
        <StatCard label="Total Nurses" value={summary.totalNurses} accent="var(--admin)" />
        <StatCard label="Unassigned Nurses" value={summary.unassignedNurses} accent={summary.unassignedNurses > 0 ? "var(--warning)" : "var(--normal)"} />
        <StatCard label="Total Patients" value={summary.totalPatients} accent="var(--doctor)" />
      </div>

      {unassigned.length > 0 && (
        <div className="card alert-card">
          ⚠ {unassigned.length} nurse{unassigned.length > 1 ? 's' : ''} not yet assigned to a doctor —{' '}
          <Link to="/admin/assignments">assign them now →</Link>
        </div>
      )}

      <div className="two-col">
        <div className="card list-card">
          <h3>Doctors</h3>
          {doctors.map(d => (
            <div key={d.username} className="list-row">
              <div>
                <b>{d.fullName}</b>
                <span className="dim"> — {d.specialization || 'General'}</span>
              </div>
              <span className="pill pill-info">{d.nurseCount} nurse{d.nurseCount === 1 ? '' : 's'}</span>
            </div>
          ))}
          {doctors.length === 0 && <div className="empty-note">No doctor accounts yet.</div>}
        </div>

        <div className="card list-card">
          <h3>Nurses</h3>
          {nurses.map(n => (
            <div key={n.username} className="list-row">
              <b>{n.fullName}</b>
              {n.assignedDoctor
                ? <span className="pill pill-normal">{n.assignedDoctor}</span>
                : <span className="pill pill-warning">Unassigned</span>}
            </div>
          ))}
          {nurses.length === 0 && <div className="empty-note">No nurse accounts yet.</div>}
        </div>
      </div>

      <style>{`
        .stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 16px; }
        .alert-card { padding: 12px 16px; margin-bottom: 16px; background: var(--warning-bg); color: var(--warning); font-size: 13px; font-weight: 600; }
        .alert-card a { color: var(--warning); text-decoration: underline; }
        .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .list-card { padding: 18px; }
        .list-card h3 { margin: 0 0 12px; font-size: 14px; }
        .list-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--border); font-size: 13px; }
        .list-row:last-child { border-bottom: none; }
        .dim { color: var(--text-dim); font-size: 12px; }
        .empty-note { color: var(--text-dim); font-size: 12.5px; padding: 8px 0; }
        @media (max-width: 900px) { .stat-grid { grid-template-columns: repeat(2, 1fr); } .two-col { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}
