import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { createPatient, getDoctors } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';

const emptyForm = {
  patientId: '', patientName: '', age: '', gender: 'Male',
  bedNumber: '', diseaseType: '', bloodGroup: '', phone: '', address: '', assignedDoctor: '',
};

export default function NurseRegisterPatient() {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [justAdded, setJustAdded] = useState(null);

  useEffect(() => {
    getDoctors().then(setDoctors).catch(() => setDoctors([]));
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    setJustAdded(null);
    try {
      const saved = await createPatient({
        ...form,
        age: form.age ? parseInt(form.age, 10) : null,
        patientId: form.patientId || undefined,
        assignedNurse: user?.fullName,
      });
      setJustAdded(saved);
      setForm(emptyForm);
    } catch (err) {
      console.error('Unable to register patient', err);
      setFormError(err.response?.data?.message || 'Could not register patient — please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2><UserPlus size={18} style={{ verticalAlign: -3, marginRight: 6 }} />Register Patient</h2>
          <div className="page-sub">Add a new patient to the monitoring system</div>
        </div>
      </div>

      {justAdded && (
        <div className="card success-banner">
          ✓ {justAdded.patientName} ({justAdded.patientId}) registered successfully — they'll now show up in Live Monitoring.
        </div>
      )}
      {formError && <div className="card error-banner">⚠ {formError}</div>}

      <form className="card add-form" onSubmit={handleRegister}>
        <label>Patient ID <span>(optional, auto-generated if blank)</span>
          <input value={form.patientId} onChange={e => setForm({ ...form, patientId: e.target.value })} />
        </label>
        <label>Full name *
          <input required value={form.patientName} onChange={e => setForm({ ...form, patientName: e.target.value })} />
        </label>
        <label>Age
          <input type="number" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} />
        </label>
        <label>Gender
          <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
            <option>Male</option><option>Female</option><option>Other</option>
          </select>
        </label>
        <label>Bed number
          <input value={form.bedNumber} onChange={e => setForm({ ...form, bedNumber: e.target.value })} />
        </label>
        <label>Disease / condition
          <input value={form.diseaseType} onChange={e => setForm({ ...form, diseaseType: e.target.value })} />
        </label>
        <label>Blood group
          <input value={form.bloodGroup} onChange={e => setForm({ ...form, bloodGroup: e.target.value })} />
        </label>
        <label>Phone
          <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
        </label>
        <label style={{ gridColumn: 'span 2' }}>Address
          <input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
        </label>
        <label>Assign a doctor <span>(optional)</span>
          <select value={form.assignedDoctor} onChange={e => setForm({ ...form, assignedDoctor: e.target.value })}>
            <option value="">— None —</option>
            {doctors.map(d => <option key={d.username} value={d.fullName}>{d.fullName}</option>)}
          </select>
        </label>

        <div className="assigned-note" style={{ gridColumn: 'span 3' }}>Will be assigned to you as attending nurse: <b>{user?.fullName}</b></div>

        <button className="btn btn-primary" style={{ background: 'var(--nurse)', gridColumn: 'span 3' }} disabled={saving}>
          {saving ? 'Registering…' : 'Register Patient'}
        </button>
      </form>

      <style>{`
        .success-banner { padding: 14px 18px; margin-bottom: 16px; background: var(--normal-bg); color: var(--normal); font-size: 13px; font-weight: 600; }
        .error-banner { padding: 14px 18px; margin-bottom: 16px; background: var(--critical-bg); color: var(--critical); font-size: 13px; font-weight: 600; }
        .add-form {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          padding: 22px;
        }
        .add-form label { display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; font-weight: 600; color: var(--text-muted); }
        .add-form label span { font-weight: 400; color: var(--text-dim); }
        .add-form input, .add-form select {
          padding: 9px 11px; border: 1px solid var(--border); border-radius: 6px; font-size: 13.5px;
          font-weight: 400; color: var(--text);
        }
        .assigned-note { font-size: 12px; color: var(--text-muted); }
        @media (max-width: 900px) { .add-form { grid-template-columns: 1fr 1fr; } }
        @media (max-width: 600px) { .add-form { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}
