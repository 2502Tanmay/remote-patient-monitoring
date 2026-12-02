import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, UserCheck } from 'lucide-react';
import { getDischargedPatients, readmitPatient } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { formatDateTime, riskPillClass } from '../../utils/format';

export default function DoctorDischargedPatients() {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDischargedPatients();
      setPatients(data);
    } catch (err) {
      console.error('Unable to load discharged patients', err);
      setError('Could not load discharge history. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const visiblePatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      const matchesMine = !onlyMine || p.assignedDoctor === user?.fullName;
      const matchesSearch = !q ||
        p.patientName?.toLowerCase().includes(q) ||
        p.patientId?.toLowerCase().includes(q) ||
        p.diseaseType?.toLowerCase().includes(q);
      return matchesMine && matchesSearch;
    });
  }, [patients, search, onlyMine, user]);

  const handleReadmit = async (patientId) => {
    setUpdatingId(patientId);
    try {
      await readmitPatient(patientId);
      await load();
    } catch (err) {
      console.error('Unable to readmit patient', err);
      alert('Could not activate this patient. Please try again.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Discharged Patients</h2>
          <div className="page-sub">Complete discharge history · {visiblePatients.length} patient{visiblePatients.length === 1 ? '' : 's'}</div>
        </div>
        <button className="btn btn-sm" onClick={load} disabled={loading}>↻ Refresh</button>
      </div>

      <div className="card discharge-note">
        <UserCheck size={18} />
        <div>
          <b>Discharge history</b>
          <div>Patients remain here after discharge. Their status and discharge date are retained until they are readmitted.</div>
        </div>
      </div>

      <div className="filters">
        <div className="search-box">
          <Search size={15} />
          <input
            placeholder="Search name, patient ID or disease…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <label className="mine-toggle">
          <input type="checkbox" checked={onlyMine} onChange={e => setOnlyMine(e.target.checked)} />
          Only my patients
        </label>
      </div>

      {error && <div className="card error-box">{error}</div>}

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Patient</th>
              <th>ID</th>
              <th>Age / Gender</th>
              <th>Disease</th>
              <th>Assigned Doctor</th>
              <th>Discharged At</th>
              <th>Risk at Discharge</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={8} className="empty-cell">Loading discharge history…</td></tr>
            )}
            {!loading && visiblePatients.map(p => (
              <tr key={p.patientId}>
                <td>
                  <Link to={`/doctor/patients/${p.patientId}`} className="patient-link">
                    {p.patientName || 'Unnamed Patient'}
                  </Link>
                </td>
                <td className="mono">{p.patientId}</td>
                <td>{p.age ?? '—'} / {p.gender || '—'}</td>
                <td>{p.diseaseType || '—'}</td>
                <td style={{ fontSize: 12.5 }}>{p.assignedDoctor || '—'}</td>
                <td>{formatDateTime(p.dischargedAt)}</td>
                <td><span className={riskPillClass(p.riskLevel)}>{p.riskLevel || '—'}</span></td>
                <td>
                  <button
                    className="btn btn-sm"
                    disabled={updatingId === p.patientId}
                    onClick={() => handleReadmit(p.patientId)}
                  >
                    {updatingId === p.patientId ? 'Activating…' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
            {!loading && visiblePatients.length === 0 && (
              <tr><td colSpan={8} className="empty-cell">No discharged patients found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .discharge-note {
          display: flex; align-items: flex-start; gap: 10px; padding: 14px 16px;
          margin-bottom: 16px; color: var(--text-muted); font-size: 12.5px;
        }
        .discharge-note svg { color: var(--doctor); flex-shrink: 0; margin-top: 1px; }
        .discharge-note b { color: var(--text); display: block; margin-bottom: 3px; }
        .filters { display: flex; gap: 12px; align-items: center; margin-bottom: 16px; }
        .search-box {
          flex: 1; display: flex; align-items: center; gap: 8px;
          border: 1px solid var(--border); border-radius: 6px; padding: 0 10px;
          background: var(--surface);
        }
        .search-box svg { color: var(--text-dim); }
        .search-box input { width: 100%; border: 0; outline: 0; background: transparent; padding: 9px 0; font-size: 13px; color: var(--text); }
        .mine-toggle { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--text-muted); white-space: nowrap; }
        .table-wrap { overflow-x: auto; }
        .patient-link { font-weight: 600; color: var(--doctor); }
        .empty-cell { text-align: center; color: var(--text-dim); padding: 34px !important; }
        .error-box { margin-bottom: 16px; color: #b42318; font-size: 13px; }
        @media (max-width: 900px) {
          .filters { flex-direction: column; align-items: stretch; }
          .mine-toggle { align-self: flex-start; }
        }
      `}</style>
    </div>
  );
}
