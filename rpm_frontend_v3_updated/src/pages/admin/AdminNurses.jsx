import { useEffect, useState, useCallback } from 'react';
import { HeartPulse, Pencil, Check, X } from 'lucide-react';
import { getNurses, getDoctors, createUser, updateUser, deleteUser, assignNurseToDoctor } from '../../api/client';

const emptyForm = { username: '', password: '', fullName: '' };

export default function AdminNurses() {
  const [nurses, setNurses] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState(null);
  const [reassigningId, setReassigningId] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ fullName: '', password: '' });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  const load = useCallback(async () => {
    const [n, d] = await Promise.all([getNurses(), getDoctors()]);
    setNurses(n);
    setDoctors(d);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await createUser({ ...form, role: 'NURSE' });
      setShowForm(false);
      setForm(emptyForm);
      await load();
    } catch (err) {
      console.error('Unable to create nurse account', err);
      setError(err.response?.data?.message || 'Could not create account — please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (username) => {
    if (!window.confirm(`Remove nurse account "${username}"?`)) return;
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

  const handleReassign = async (username, doctorFullName) => {
    setReassigningId(username);
    try {
      await assignNurseToDoctor(username, doctorFullName);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update assignment.');
    } finally {
      setReassigningId(null);
    }
  };

  const startEdit = (n) => {
    setEditingId(n.username);
    setEditForm({ fullName: n.fullName, password: '' });
    setEditError('');
  };

  const cancelEdit = () => { setEditingId(null); setEditError(''); };

  const saveEdit = async (username) => {
    setEditSaving(true);
    setEditError('');
    try {
      const payload = { fullName: editForm.fullName };
      if (editForm.password) payload.password = editForm.password;
      await updateUser(username, payload);
      setEditingId(null);
      await load();
    } catch (err) {
      console.error('Unable to update nurse account', err);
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
          <h2><HeartPulse size={18} style={{ verticalAlign: -3, marginRight: 6 }} />Nurses</h2>
          <div className="page-sub">Manage nurse accounts</div>
        </div>
        <button className="btn btn-primary" style={{ background: 'var(--admin)' }} onClick={() => setShowForm(s => !s)}>
          {showForm ? 'Cancel' : '+ Add Nurse'}
        </button>
      </div>

      {showForm && (
        <form className="card add-form" onSubmit={handleCreate}>
          <input placeholder="Username" required value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} />
          <input placeholder="Password" type="password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
          <input placeholder="Full name (e.g. Nurse Priya Singh)" required value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} />
          {error && <div className="form-error">⚠ {error}</div>}
          <button className="btn btn-primary" style={{ background: 'var(--admin)' }} disabled={saving}>
            {saving ? 'Creating…' : 'Create Nurse Account'}
          </button>
        </form>
      )}

      <div className="card">
        <table>
          <thead><tr><th>Full Name</th><th>Username</th><th>Assigned Doctor</th><th style={{ width: 200 }}></th></tr></thead>
          <tbody>
            {nurses.map(n => (
              editingId === n.username ? (
                <tr key={n.username} className="edit-row">
                  <td>
                    <input value={editForm.fullName} onChange={e => setEditForm({ ...editForm, fullName: e.target.value })} />
                  </td>
                  <td>{n.username}</td>
                  <td colSpan={2}>
                    <input type="password" value={editForm.password} onChange={e => setEditForm({ ...editForm, password: e.target.value })}
                      placeholder="New password (optional)" style={{ marginRight: 8, width: 160 }} />
                    <button className="btn btn-sm btn-primary" style={{ background: 'var(--admin)' }} disabled={editSaving} onClick={() => saveEdit(n.username)}>
                      <Check size={13} /> {editSaving ? 'Saving…' : 'Save'}
                    </button>{' '}
                    <button className="btn btn-sm" onClick={cancelEdit}><X size={13} /> Cancel</button>
                    {editError && <div className="form-error" style={{ marginTop: 6 }}>⚠ {editError}</div>}
                  </td>
                </tr>
              ) : (
                <tr key={n.username}>
                  <td><b>{n.fullName}</b></td>
                  <td>{n.username}</td>
                  <td>
                    <select value={n.assignedDoctor || ''} disabled={reassigningId === n.username}
                      onChange={e => handleReassign(n.username, e.target.value)}>
                      <option value="">— Unassigned —</option>
                      {doctors.map(d => <option key={d.username} value={d.fullName}>{d.fullName}</option>)}
                    </select>
                  </td>
                  <td>
                    <button className="btn btn-sm" onClick={() => startEdit(n)}><Pencil size={12} /> Edit</button>{' '}
                    <button className="btn btn-sm btn-danger" disabled={removingId === n.username} onClick={() => handleRemove(n.username)}>
                      {removingId === n.username ? 'Removing…' : 'Remove'}
                    </button>
                  </td>
                </tr>
              )
            ))}
            {nurses.length === 0 && (
              <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 24 }}>
                No nurse accounts yet — use "+ Add Nurse" to create one.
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
        td select { padding: 6px 8px; border: 1px solid var(--border); border-radius: 6px; font-size: 12.5px; min-width: 180px; }
        .edit-row input { padding: 7px 9px; border: 1px solid var(--admin); border-radius: 6px; font-size: 13px; width: 100%; }
        .edit-row { background: var(--admin-bg); }
      `}</style>
    </div>
  );
}
