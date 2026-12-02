import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getPatientCards, getReportHistory, runRiskAssessment } from '../../api/client';
import usePolling from '../../hooks/usePolling';
import { formatDateTime } from '../../utils/format';

function riskLevelPillClass(risk) {
  switch ((risk || '').toLowerCase()) {
    case 'high': return 'pill pill-critical';
    case 'medium': return 'pill pill-warning';
    case 'low': return 'pill pill-normal';
    default: return 'pill pill-muted';
  }
}

export default function DoctorReports() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [riskFilter, setRiskFilter] = useState('All');
  const [assessingId, setAssessingId] = useState(null);

  const load = useCallback(async () => {
    const patients = await getPatientCards();
    const perPatient = await Promise.all(
      patients.map(p => getReportHistory(p.patientId).then(reports =>
        reports.map(r => ({ ...r, patientName: p.patientName, patientId: p.patientId }))
      ))
    );
    const flattened = perPatient.flat().sort((a, b) => new Date(b.generatedAt) - new Date(a.generatedAt));
    setRows(flattened);
    setLoading(false);
  }, []);

  usePolling(load, 8000);

  const handleAssess = async (patientId) => {
    setAssessingId(patientId);
    try { await runRiskAssessment(patientId); await load(); }
    finally { setAssessingId(null); }
  };

  const filtered = riskFilter === 'All' ? rows : rows.filter(r => (r.riskLevel || '') === riskFilter);
  const patientIds = [...new Map(rows.map(r => [r.patientId, r.patientName])).entries()];

  if (loading) return <div>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Reports</h2>
          <div className="page-sub">Risk assessment history across all patients</div>
        </div>
        <select value={riskFilter} onChange={e => setRiskFilter(e.target.value)} className="filter-select">
          <option>All</option><option>Low</option><option>Medium</option><option>High</option>
        </select>
      </div>

      {patientIds.length > 0 && (
        <div className="card quick-assess">
          <span className="qa-label">Run a fresh assessment:</span>
          {patientIds.map(([id, name]) => (
            <button key={id} className="btn btn-sm" disabled={assessingId === id} onClick={() => handleAssess(id)}>
              {assessingId === id ? 'Assessing…' : name}
            </button>
          ))}
        </div>
      )}

      <div className="card">
        <table>
          <thead>
            <tr><th>Patient</th><th>Risk Level</th><th>HR Trend</th><th>Recommendation</th><th>Generated</th></tr>
          </thead>
          <tbody>
            {filtered.map(r => (
              <tr key={r.id}>
                <td><Link to={`/doctor/patients/${r.patientId}`}>{r.patientName}</Link></td>
                <td><span className={riskLevelPillClass(r.riskLevel)}>{r.riskLevel || '—'}</span></td>
                <td>{r.heartRateTrend != null ? `${r.heartRateTrend > 0 ? '+' : ''}${r.heartRateTrend}%` : '—'}</td>
                <td>{r.recommendation || '—'}</td>
                <td>{formatDateTime(r.generatedAt)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 24 }}>
                No reports yet — run an assessment above to generate one.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .filter-select { padding: 8px 12px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
        .quick-assess { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 14px 18px; margin-bottom: 16px; }
        .qa-label { font-size: 12.5px; color: var(--text-muted); margin-right: 4px; }
      `}</style>
    </div>
  );
}
