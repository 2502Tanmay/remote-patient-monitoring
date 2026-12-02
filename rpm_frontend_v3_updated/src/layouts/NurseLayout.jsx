import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Activity, UserPlus, AlertOctagon, Bell, Pill, FileText, UserCircle2 } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import PatientAvatar from '../components/PatientAvatar';
import GlobalLiveAlertToast from '../components/GlobalLiveAlertToast';
import { useAuth } from '../auth/AuthContext';

const links = [
  { to: '/nurse', label: 'Live Monitoring', end: true, icon: Activity },
  { to: '/nurse/register', label: 'Register Patient', icon: UserPlus },
  { to: '/nurse/critical', label: 'Critical Patients', icon: AlertOctagon },
  { to: '/nurse/alerts', label: 'Alert Monitor', icon: Bell },
  { to: '/nurse/medications', label: 'Medications', icon: Pill },
  { to: '/nurse/reports', label: 'Reports', icon: FileText },
  { to: '/nurse/profile', label: 'Profile', icon: UserCircle2 },
];

export default function NurseLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login/nurse');
  };

  return (
    <div className="app-shell">
      <GlobalLiveAlertToast />
      <aside className="side side-nurse">
        <div className="side-brand">
          <PatientAvatar name={user?.fullName} size={36} />
          <div>
            <div className="brand-name">{user?.fullName || 'Nurse'}</div>
            <div className="brand-role">Staff Nurse</div>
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
          <div className="side-footer">RPM System — Patient Monitoring</div>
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
        .side-nurse { background: var(--nurse); color: #fff; }
        .side-brand { display: flex; align-items: center; gap: 10px; margin-bottom: 32px; padding: 0 6px; }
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
