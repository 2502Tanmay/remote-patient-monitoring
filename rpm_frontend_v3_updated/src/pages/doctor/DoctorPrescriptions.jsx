import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getPatientCards, getReminders, createReminder, deleteReminder } from '../../api/client';
import usePolling from '../../hooks/usePolling';
import { formatDateTime } from '../../utils/format';

const emptyForm = { patientId: '', medicationName: '', reminderType: 'MEDICATION', reminderTime: '', message: '' };

export default function DoctorPrescriptions() {
  const [patients, setPatients] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    const p = await getPatientCards();
    setPatients(p);
    const perPatient = await Promise.all(
      p.map(pt => getReminders(pt.patientId).then(reminders =>
        reminders.map(r => ({ ...r, patientName: pt.patientName, patientId: pt.patientId }))
      ))
    );
    const flattened = perPatient.flat().sort((a, b) => new Date(b.reminderTime) - new Date(a.reminderTime));
    setRows(flattened);
    setLoading(false);
  }, []);

  usePolling(load, 8000);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await createReminder({
        ...form,
        reminderTime: form.reminderTime ? new Date(form.reminderTime).toISOString() : null,
      });
      setShowForm(false);
      setForm(emptyForm);
      await load();
    } catch (err) {
      console.error('Unable to create prescription', err);
      setFormError(err.response?.data?.message || 'Could not save — please check the fields and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await deleteReminder(id);
    await load();
  };

  const filtered = rows
    .filter(r => typeFilter === 'All' || r.reminderType === typeFilter)
    .filter(r => statusFilter === 'All' || (statusFilter === 'Completed' ? r.completed : !r.completed));

  if (loading) return <div>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Prescriptions</h2>
          <div className="page-sub">Medications, appointments &amp; follow-ups prescribed across all patients</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="filter-select">
            <option value="All">All types</option>
            <option value="MEDICATION">Medication</option>
            <option value="APPOINTMENT">Appointment</option>
            <option value="FOLLOW_UP">Follow-up</option>
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="filter-select">
            <option value="All">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
          </select>
          <button className="btn btn-primary" style={{ background: 'var(--doctor)' }} onClick={() => setShowForm(s => !s)}>
            {showForm ? 'Cancel' : '+ New Prescription'}
          </button>
        </div>
      </div>

      {showForm && (
        <form className="card add-form" onSubmit={handleCreate}>
          <select required value={form.patientId} onChange={e => setForm({ ...form, patientId: e.target.value })}>
            <option value="">Select patient…</option>
            {patients.map(p => <option key={p.patientId} value={p.patientId}>{p.patientName} ({p.patientId})</option>)}
          </select>
          <select value={form.reminderType} onChange={e => setForm({ ...form, reminderType: e.target.value })}>
            <option value="MEDICATION">Medication</option>
            <option value="APPOINTMENT">Appointment</option>
            <option value="FOLLOW_UP">Follow-up</option>
          </select>
          <input placeholder="Medication / appointment name" required value={form.medicationName}
            onChange={e => setForm({ ...form, medicationName: e.target.value })} />
          <input type="datetime-local" required value={form.reminderTime}
            onChange={e => setForm({ ...form, reminderTime: e.target.value })} />
          <input placeholder="Instructions / dosage / notes" value={form.message}
            onChange={e => setForm({ ...form, message: e.target.value })} style={{ gridColumn: 'span 2' }} />
          {formError && <div className="form-error">⚠ {formError}</div>}
          <button className="btn btn-primary" style={{ background: 'var(--doctor)' }} disabled={saving}>
            {saving ? 'Saving…' : 'Save Prescription'}
          </button>
        </form>
      )}

      <div className="card">
        <table>
          <thead>
            <tr><th>Patient</th><th>Type</th><th>Medication / Details</th><th>Scheduled</th><th>Status</th><th>Instructions</th><th></th></tr>
          </thead>
          <tbody>
            {filtered.map(r => (
              <tr key={r.id}>
                <td><Link to={`/doctor/patients/${r.patientId}`}>{r.patientName}</Link></td>
                <td>{r.reminderType?.replace('_', ' ') || 'MEDICATION'}</td>
                <td>{r.medicationName}</td>
                <td>{formatDateTime(r.reminderTime)}</td>
                <td><span className={r.completed ? 'pill pill-normal' : 'pill pill-warning'}>{r.completed ? 'Completed' : 'Pending'}</span></td>
                <td>{r.message || '—'}</td>
                <td><button className="btn btn-sm btn-danger" onClick={() => handleDelete(r.id)}>Remove</button></td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 24 }}>
                No prescriptions yet — use "+ New Prescription" to add one.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .filter-select { padding: 8px 12px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
        .add-form {
          display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;
          padding: 18px; margin-bottom: 18px;
        }
        .add-form input, .add-form select { padding: 8px 10px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
        .form-error { grid-column: span 2; padding: 8px 12px; border-radius: 8px; background: var(--critical-bg); color: var(--critical); font-size: 12px; }
        .add-form button { grid-column: span 2; }
      `}</style>
    </div>
  );
}
