import { useEffect, useState, useCallback } from 'react';
import { Stethoscope, Pencil, Check, X } from 'lucide-react';
import { getDoctors, createUser, updateUser, deleteUser } from '../../api/client';

const emptyForm = { username: '', password: '', fullName: '', specialization: '' };

export default function AdminDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ fullName: '', specialization: '', password: '' });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  const load = useCallback(async () => {
    setDoctors(await getDoctors());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await createUser({ ...form, role: 'DOCTOR' });
      setShowForm(false);
      setForm(emptyForm);
      await load();
    } catch (err) {
      console.error('Unable to create doctor account', err);
      setError(err.response?.data?.message || 'Could not create account — please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (username) => {
    if (!window.confirm(`Remove doctor account "${username}"? Nurses assigned to them will need reassigning.`)) return;
    setRemovingId(username);
    try {
      await deleteUser(username);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not remove account.');
    } finally {
      setRemovingId(null);
    }
  };

  const startEdit = (d) => {
    setEditingId(d.username);
    setEditForm({ fullName: d.fullName, specialization: d.specialization || '', password: '' });
    setEditError('');
  };

  const cancelEdit = () => { setEditingId(null); setEditError(''); };

  const saveEdit = async (username) => {
    setEditSaving(true);
    setEditError('');
    try {
      const payload = { fullName: editForm.fullName, specialization: editForm.specialization };
      if (editForm.password) payload.password = editForm.password;
      await updateUser(username, payload);
      setEditingId(null);
      await load();
    } catch (err) {
      console.error('Unable to update doctor account', err);
      setEditError(err.response?.data?.message || 'Could not save changes.');
    } finally {
      setEditSaving(false);
    }
  };

  if (loading) return <div>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2><Stethoscope size={18} style={{ verticalAlign: -3, marginRight: 6 }} />Doctors</h2>
          <div className="page-sub">Manage doctor accounts</div>
        </div>
        <button className="btn btn-primary" style={{ background: 'var(--admin)' }} onClick={() => setShowForm(s => !s)}>
          {showForm ? 'Cancel' : '+ Add Doctor'}
        </button>
      </div>

      {showForm && (
        <form className="card add-form" onSubmit={handleCreate}>
          <input placeholder="Username" required value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} />
          <input placeholder="Password" type="password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
          <input placeholder="Full name (e.g. Dr. Jane Doe)" required value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} />
          <input placeholder="Specialization (e.g. Cardiologist)" value={form.specialization} onChange={e => setForm({ ...form, specialization: e.target.value })} />
          {error && <div className="form-error">⚠ {error}</div>}
          <button className="btn btn-primary" style={{ background: 'var(--admin)' }} disabled={saving}>
            {saving ? 'Creating…' : 'Create Doctor Account'}
          </button>
        </form>
      )}

      <div className="card">
        <table>
          <thead><tr><th>Full Name</th><th>Username</th><th>Specialization</th><th>Nurses Assigned</th><th style={{ width: 180 }}></th></tr></thead>
          <tbody>
            {doctors.map(d => (
              editingId === d.username ? (
                <tr key={d.username} className="edit-row">
                  <td>
                    <input value={editForm.fullName} onChange={e => setEditForm({ ...editForm, fullName: e.target.value })} />
                  </td>
                  <td>{d.username}</td>
                  <td>
                    <input value={editForm.specialization} onChange={e => setEditForm({ ...editForm, specialization: e.target.value })} placeholder="Specialization" />
                  </td>
                  <td colSpan={2}>
                    <input type="password" value={editForm.password} onChange={e => setEditForm({ ...editForm, password: e.target.value })}
                      placeholder="New password (optional)" style={{ marginRight: 8, width: 160 }} />
                    <button className="btn btn-sm btn-primary" style={{ background: 'var(--admin)' }} disabled={editSaving} onClick={() => saveEdit(d.username)}>
                      <Check size={13} /> {editSaving ? 'Saving…' : 'Save'}
                    </button>{' '}
                    <button className="btn btn-sm" onClick={cancelEdit}><X size={13} /> Cancel</button>
                    {editError && <div className="form-error" style={{ marginTop: 6 }}>⚠ {editError}</div>}
                  </td>
                </tr>
              ) : (
                <tr key={d.username}>
                  <td><b>{d.fullName}</b></td>
                  <td>{d.username}</td>
                  <td>{d.specialization || '—'}</td>
                  <td><span className="pill pill-info">{d.nurseCount}</span></td>
                  <td>
                    <button className="btn btn-sm" onClick={() => startEdit(d)}><Pencil size={12} /> Edit</button>{' '}
                    <button className="btn btn-sm btn-danger" disabled={removingId === d.username} onClick={() => handleRemove(d.username)}>
                      {removingId === d.username ? 'Removing…' : 'Remove'}
                    </button>
                  </td>
                </tr>
              )
            ))}
            {doctors.length === 0 && (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 24 }}>
                No doctor accounts yet — use "+ Add Doctor" to create one.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .add-form {
          display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px;
          padding: 20px; margin-bottom: 18px;
        }
        .add-form input { padding: 9px 11px; border: 1px solid var(--border); border-radius: 6px; font-size: 13.5px; }
        .form-error { grid-column: span 2; padding: 8px 12px; border-radius: 8px; background: var(--critical-bg); color: var(--critical); font-size: 12px; }
        .add-form button { grid-column: span 2; }
        .edit-row input { padding: 7px 9px; border: 1px solid var(--admin); border-radius: 6px; font-size: 13px; width: 100%; }
        .edit-row { background: var(--admin-bg); }
      `}</style>
    </div>
  );
}
