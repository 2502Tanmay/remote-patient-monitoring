import { UserCircle2 } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import PatientAvatar from './PatientAvatar';

export default function ProfilePage({ roleLabel, accentVar }) {
  const { user } = useAuth();

  return (
    <div>
      <div className="page-header">
        <div>
          <h2><UserCircle2 size={18} style={{ verticalAlign: -3, marginRight: 6 }} />Profile</h2>
          <div className="page-sub">Your account details</div>
        </div>
      </div>

      <div className="card profile-card">
        <PatientAvatar name={user?.fullName} size={64} />
        <div>
          <div className="profile-name">{user?.fullName || '—'}</div>
          <div className="profile-role" style={{ color: `var(${accentVar})` }}>
            {user?.specialization || roleLabel}
          </div>
        </div>
      </div>

      <div className="card profile-fields">
        <div className="pf-row"><span>Username</span><b>{user?.username || '—'}</b></div>
        <div className="pf-row"><span>Role</span><b>{user?.role || '—'}</b></div>
        {user?.specialization && <div className="pf-row"><span>Specialization</span><b>{user.specialization}</b></div>}
        <div className="pf-row pf-note">
          Account details are managed by your system administrator and can't be edited from here yet.
        </div>
      </div>

      <style>{`
        .profile-card { display: flex; align-items: center; gap: 18px; padding: 24px; margin-bottom: 16px; }
        .profile-name { font-size: 18px; font-weight: 700; }
        .profile-role { font-size: 13px; font-weight: 600; margin-top: 2px; }
        .profile-fields { padding: 6px 0; }
        .pf-row { display: flex; justify-content: space-between; padding: 12px 20px; border-bottom: 1px solid var(--border); font-size: 13px; }
        .pf-row:last-child { border-bottom: none; }
        .pf-row span { color: var(--text-muted); }
        .pf-note { color: var(--text-dim); font-size: 12px; font-style: italic; justify-content: flex-start; }
      `}</style>
    </div>
  );
}
