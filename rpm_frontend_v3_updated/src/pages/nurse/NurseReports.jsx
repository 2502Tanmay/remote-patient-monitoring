import { useState, useCallback } from 'react';
import { FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getPatientCards, getReportHistory } from '../../api/client';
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

export default function NurseReports() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [riskFilter, setRiskFilter] = useState('All');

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

  const filtered = riskFilter === 'All' ? rows : rows.filter(r => (r.riskLevel || '') === riskFilter);

  if (loading) return <div>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2><FileText size={18} style={{ verticalAlign: -3, marginRight: 6 }} />Reports</h2>
          <div className="page-sub">Risk assessment history across all patients</div>
        </div>
        <select value={riskFilter} onChange={e => setRiskFilter(e.target.value)} className="filter-select">
          <option>All</option><option>Low</option><option>Medium</option><option>High</option>
        </select>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>Patient</th><th>Risk Level</th><th>HR Trend</th><th>Recommendation</th><th>Generated</th></tr>
          </thead>
          <tbody>
            {filtered.map(r => (
              <tr key={r.id}>
                <td><Link to={`/nurse`}>{r.patientName}</Link></td>
                <td><span className={riskLevelPillClass(r.riskLevel)}>{r.riskLevel || '—'}</span></td>
                <td>{r.heartRateTrend != null ? `${r.heartRateTrend > 0 ? '+' : ''}${r.heartRateTrend}%` : '—'}</td>
                <td>{r.recommendation || '—'}</td>
                <td>{formatDateTime(r.generatedAt)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 24 }}>
                No reports yet — a doctor needs to run a risk assessment first.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .filter-select { padding: 8px 12px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
      `}</style>
    </div>
  );
}
