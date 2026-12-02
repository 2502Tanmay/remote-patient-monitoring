import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, UserCheck, Bell, FileText, ClipboardList, UserCircle2 } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import PatientAvatar from '../components/PatientAvatar';
import { useAuth } from '../auth/AuthContext';

const links = [
  { to: '/doctor', label: 'Overview', end: true, icon: LayoutDashboard },
  { to: '/doctor/patients', label: 'Patients', icon: Users },
  { to: '/doctor/discharged', label: 'Discharged Patients', icon: UserCheck },
  { to: '/doctor/alerts', label: 'Alerts', icon: Bell },
  { to: '/doctor/reports', label: 'Reports', icon: FileText },
  { to: '/doctor/prescriptions', label: 'Prescriptions', icon: ClipboardList },
  { to: '/doctor/profile', label: 'Profile', icon: UserCircle2 },
];

export default function DoctorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login/doctor');
  };

  return (
    <div className="app-shell">
      <aside className="side side-doctor">
        <div className="side-brand">
          <PatientAvatar name={user?.fullName} size={36} />
          <div>
            <div className="brand-name">{user?.fullName || 'Doctor'}</div>
            <div className="brand-role">{user?.specialization || 'Physician'}</div>
          </div>
        </div>
        <ThemeToggle placement="sidebar" />
        <nav className="side-nav">
          {links.map(l => {
            const Icon = l.icon;
            return (
              <NavLink key={l.to} to={l.to} end={l.end}
                className={({ isActive }) => 'side-link' + (isActive ? ' active' : '')}>
                <Icon size={15} /> {l.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="side-footer-block">
          <button className="logout-btn" onClick={handleLogout}>Log out</button>
          <div className="side-footer">RPM System — Doctor Dashboard</div>
        </div>
      </aside>
      <div className="main-panel">
        <Outlet />
      </div>

      <style>{`
        .side {
          width: 220px;
          flex-shrink: 0;
          height: 100%;
          min-height: 0;
          padding: 24px 16px;
          display: flex;
          flex-direction: column;
        }
        .side-doctor { background: var(--doctor); color: #fff; }
        .side-brand { display: flex; align-items: center; gap: 10px; margin-bottom: 32px; padding: 0 6px; }
        .brand-avatar {
          width: 36px; height: 36px; border-radius: 50%;
          background: rgba(255,255,255,0.18);
          display: flex; align-items: center; justify-content: center;
          font-size: 13px; font-weight: 700;
        }
        .brand-name { font-size: 13px; font-weight: 600; }
        .brand-role { font-size: 11px; opacity: 0.75; }
        .side-nav { display: flex; flex-direction: column; gap: 2px; }
        .side-link {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 9px 12px;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 500;
          color: rgba(255,255,255,0.8);
        }
        .side-link:hover { background: rgba(255,255,255,0.08); }
        .side-link.active { background: rgba(255,255,255,0.16); color: #fff; }
        .side-footer-block { margin-top: auto; }
        .logout-btn {
          width: 100%; text-align: left; background: rgba(255,255,255,0.1); border: none;
          color: #fff; font-size: 12.5px; padding: 8px 12px; border-radius: 6px; margin-bottom: 12px;
        }
        .logout-btn:hover { background: rgba(255,255,255,0.18); }
        .side-footer { font-size: 10.5px; opacity: 0.6; padding: 0 6px; }
      `}</style>
    </div>
  );
}
