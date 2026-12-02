import { useEffect, useState, useCallback } from 'react';
import { Users2 } from 'lucide-react';
import { getNurses, getDoctors, assignNurseToDoctor } from '../../api/client';

export default function AdminAssignments() {
  const [nurses, setNurses] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNurse, setSelectedNurse] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [n, d] = await Promise.all([getNurses(), getDoctors()]);
    setNurses(n);
    setDoctors(d);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedNurse) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const nurse = nurses.find(n => n.username === selectedNurse);
      await assignNurseToDoctor(selectedNurse, selectedDoctor);
      setMessage(selectedDoctor
        ? `${nurse?.fullName} is now assigned to ${selectedDoctor}.`
        : `${nurse?.fullName} has been unassigned.`);
      setSelectedNurse('');
      setSelectedDoctor('');
      await load();
    } catch (err) {
      console.error('Unable to assign nurse', err);
      setError(err.response?.data?.message || 'Could not save the assignment — please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div>Loading…</div>;

  const byDoctor = doctors.map(d => ({
    doctor: d,
    nurses: nurses.filter(n => n.assignedDoctor === d.fullName),
  }));
  const unassigned = nurses.filter(n => !n.assignedDoctor);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2><Users2 size={18} style={{ verticalAlign: -3, marginRight: 6 }} />Assign Nurse to Doctor</h2>
          <div className="page-sub">Pair nurses with the doctor they support</div>
        </div>
      </div>

      <form className="card assign-form" onSubmit={handleAssign}>
        <label>Nurse
          <select required value={selectedNurse} onChange={e => setSelectedNurse(e.target.value)}>
            <option value="">Select a nurse…</option>
            {nurses.map(n => (
              <option key={n.username} value={n.username}>
                {n.fullName}{n.assignedDoctor ? ` (currently: ${n.assignedDoctor})` : ' (unassigned)'}
              </option>
            ))}
          </select>
        </label>
        <label>Doctor
          <select value={selectedDoctor} onChange={e => setSelectedDoctor(e.target.value)}>
            <option value="">— Unassign —</option>
            {doctors.map(d => <option key={d.username} value={d.fullName}>{d.fullName} ({d.specialization || 'General'})</option>)}
          </select>
        </label>
        {message && <div className="msg-ok" style={{ gridColumn: 'span 3' }}>✓ {message}</div>}
        {error && <div className="form-error" style={{ gridColumn: 'span 3' }}>⚠ {error}</div>}
        <button className="btn btn-primary" style={{ background: 'var(--admin)' }} disabled={saving || !selectedNurse}>
          {saving ? 'Saving…' : 'Assign'}
        </button>
      </form>

      <div className="assign-groups">
        {byDoctor.map(({ doctor, nurses: assigned }) => (
          <div key={doctor.username} className="card group-card">
            <div className="group-head">
              <b>{doctor.fullName}</b>
              <span className="dim">{doctor.specialization || 'General'}</span>
            </div>
            {assigned.length === 0
              ? <div className="empty-note">No nurses assigned yet.</div>
              : assigned.map(n => <div key={n.username} className="group-row">{n.fullName}</div>)}
          </div>
        ))}

        <div className="card group-card">
          <div className="group-head"><b>Unassigned</b></div>
          {unassigned.length === 0
            ? <div className="empty-note">Every nurse is assigned. ✓</div>
            : unassigned.map(n => <div key={n.username} className="group-row group-row-warn">{n.fullName}</div>)}
        </div>
      </div>

      <style>{`
        .assign-form { display: grid; grid-template-columns: 1fr 1fr auto; gap: 14px; align-items: end; padding: 20px; margin-bottom: 20px; }
        .assign-form label { display: flex; flex-direction: column; gap: 6px; font-size: 12px; font-weight: 600; color: var(--text-muted); }
        .assign-form select { padding: 9px 11px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
        .msg-ok { padding: 8px 12px; border-radius: 8px; background: var(--normal-bg); color: var(--normal); font-size: 12px; font-weight: 600; }
        .form-error { padding: 8px 12px; border-radius: 8px; background: var(--critical-bg); color: var(--critical); font-size: 12px; }
        .assign-groups { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
        .group-card { padding: 16px; }
        .group-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 2px solid var(--admin); }
        .group-head .dim { font-size: 11px; color: var(--text-dim); }
        .group-row { padding: 6px 0; font-size: 13px; border-bottom: 1px solid var(--border); }
        .group-row:last-child { border-bottom: none; }
        .group-row-warn { color: var(--warning); font-weight: 600; }
        .empty-note { color: var(--text-dim); font-size: 12px; padding: 4px 0; }
        @media (max-width: 800px) { .assign-form { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}
