import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getPatients, createPatient, dischargePatient, readmitPatient } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { riskPillClass } from '../../utils/format';

const emptyForm = {
  patientId: '', patientName: '', age: '', gender: 'Male',
  bedNumber: '', diseaseType: '', bloodGroup: '', phone: '', address: '',
};

export default function DoctorPatients() {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [risk, setRisk] = useState('All');
  const [onlyMine, setOnlyMine] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    const params = {};
    if (search) params.search = search;
    if (status !== 'All') params.status = status;
    if (risk !== 'All') params.risk = risk;
    const data = await getPatients(params);
    setPatients(data);
  }, [search, status, risk]);

  useEffect(() => { load(); }, [load]);

  const visiblePatients = useMemo(() => {
    if (!onlyMine) return patients;
    return patients.filter(p => p.assignedDoctor === user?.fullName);
  }, [patients, onlyMine, user]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    await createPatient({
      ...form,
      age: form.age ? parseInt(form.age, 10) : null,
      patientId: form.patientId || undefined,
      assignedDoctor: user?.fullName,
    });
    setSaving(false);
    setShowForm(false);
    setForm(emptyForm);
    load();
  };

  const changeStatus = async (patientId, nextStatus) => {
    setUpdatingId(patientId);
    try {
      if (nextStatus === 'DISCHARGED') await dischargePatient(patientId);
      else await readmitPatient(patientId);
      await load();
    } catch (err) {
      console.error('Unable to change patient status', err);
      alert('Could not update patient status — see console for details.');
    } finally { setUpdatingId(null); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Patients</h2>
          <div className="page-sub">{visiblePatients.length} patients</div>
        </div>
        <button className="btn btn-primary" style={{ background: 'var(--doctor)' }} onClick={() => setShowForm(s => !s)}>
          {showForm ? 'Cancel' : '+ Add Patient'}
        </button>
      </div>

      {showForm && (
        <form className="card add-form" onSubmit={handleAdd}>
          <input placeholder="Patient ID (optional, auto if blank)" value={form.patientId}
            onChange={e => setForm({ ...form, patientId: e.target.value })} />
          <input placeholder="Full name" required value={form.patientName}
            onChange={e => setForm({ ...form, patientName: e.target.value })} />
          <input placeholder="Age" type="number" value={form.age}
            onChange={e => setForm({ ...form, age: e.target.value })} />
          <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
            <option>Male</option><option>Female</option><option>Other</option>
          </select>
          <input placeholder="Bed number" value={form.bedNumber}
            onChange={e => setForm({ ...form, bedNumber: e.target.value })} />
          <input placeholder="Disease / condition" value={form.diseaseType}
            onChange={e => setForm({ ...form, diseaseType: e.target.value })} />
          <input placeholder="Blood group" value={form.bloodGroup}
            onChange={e => setForm({ ...form, bloodGroup: e.target.value })} />
          <input placeholder="Phone" value={form.phone}
            onChange={e => setForm({ ...form, phone: e.target.value })} />
          <input placeholder="Address" value={form.address}
            onChange={e => setForm({ ...form, address: e.target.value })} />
          <div className="assigned-note">Will be assigned to you: <b>{user?.fullName}</b></div>
          <button className="btn btn-primary" style={{ background: 'var(--doctor)' }} disabled={saving}>
            {saving ? 'Saving…' : 'Create / Save Patient'}
          </button>
        </form>
      )}

      <div className="filters">
        <input placeholder="Search patient…" value={search} onChange={e => setSearch(e.target.value)} />
        <select value={status} onChange={e => setStatus(e.target.value)}>
          <option>All</option><option>ACTIVE</option><option>DISCHARGED</option>
        </select>
        <select value={risk} onChange={e => setRisk(e.target.value)}>
          <option>All</option><option>Normal</option><option>Warning</option><option>Critical</option>
        </select>
        <label className="mine-toggle">
          <input type="checkbox" checked={onlyMine} onChange={e => setOnlyMine(e.target.checked)} />
          Only my patients
        </label>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Patient Name</th><th>ID</th><th>Age / Gender</th><th>Bed</th>
              <th>Disease</th><th>Assigned Doctor</th><th>Status</th><th>Risk</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {visiblePatients.map(p => (
              <tr key={p.patientId}>
                <td>
                  <Link to={`/doctor/patients/${p.patientId}`} style={{ fontWeight: 600, color: 'var(--doctor)' }}>
                    {p.patientName}
                  </Link>
                </td>
                <td className="mono">{p.patientId}</td>
                <td>{p.age} / {p.gender}</td>
                <td>{p.bedNumber || '—'}</td>
                <td>{p.diseaseType || '—'}</td>
                <td style={{ fontSize: 12.5 }}>{p.assignedDoctor || '—'}</td>
                <td><span className="pill pill-muted">{p.status}</span></td>
                <td><span className={riskPillClass(p.riskLevel)}>{p.riskLevel}</span></td>
                <td>{p.status !== 'DISCHARGED' ? <button className="btn btn-danger btn-sm" disabled={updatingId === p.patientId} onClick={() => changeStatus(p.patientId, 'DISCHARGED')}>Discharge</button> : <button className="btn btn-sm" disabled={updatingId === p.patientId} onClick={() => changeStatus(p.patientId, 'ACTIVE')}>Activate</button>}</td>
              </tr>
            ))}
            {visiblePatients.length === 0 && (
              <tr><td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 30 }}>No patients match.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .filters { display: flex; gap: 10px; margin-bottom: 16px; align-items: center; }
        .filters input, .filters select {
          padding: 8px 12px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px;
        }
        .filters input { flex: 1; }
        .mine-toggle { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--text-muted); white-space: nowrap; }
        .add-form {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
          padding: 18px;
          margin-bottom: 18px;
        }
        .add-form input, .add-form select {
          padding: 8px 10px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px;
        }
        .assigned-note { grid-column: span 3; font-size: 12px; color: var(--text-muted); }
        .add-form button { grid-column: span 3; }
      `}</style>
    </div>
  );
}
