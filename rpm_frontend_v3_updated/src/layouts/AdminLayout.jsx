import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Stethoscope, HeartPulse, Users2, Cpu, UserCircle2, ShieldCheck } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import PatientAvatar from '../components/PatientAvatar';
import { useAuth } from '../auth/AuthContext';

const links = [
  { to: '/admin', label: 'Overview', end: true, icon: LayoutDashboard },
  { to: '/admin/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/admin/nurses', label: 'Nurses', icon: HeartPulse },
  { to: '/admin/assignments', label: 'Assign Nurse to Doctor', icon: Users2 },
  { to: '/admin/devices', label: 'Devices', icon: Cpu },
  { to: '/admin/profile', label: 'Profile', icon: UserCircle2 },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login/admin');
  };

  return (
    <div className="app-shell">
      <aside className="side side-admin">
        <div className="side-brand">
          {user?.fullName ? <PatientAvatar name={user.fullName} size={36} /> : <div className="brand-avatar"><ShieldCheck size={18} /></div>}
          <div>
            <div className="brand-name">{user?.fullName || 'Admin'}</div>
            <div className="brand-role">System Administrator</div>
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
          <div className="side-footer">RPM System — Admin Console</div>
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
        .side-admin { background: linear-gradient(160deg, #4C1D95, #7C3AED); color: #fff; }
        .side-brand { display: flex; align-items: center; gap: 10px; margin-bottom: 32px; padding: 0 6px; }
        .brand-avatar {
          width: 36px; height: 36px; border-radius: 50%;
          background: rgba(255,255,255,0.18);
          display: flex; align-items: center; justify-content: center;
        }
        .brand-name { font-size: 13px; font-weight: 600; }
        .brand-role { font-size: 11px; opacity: 0.75; }
        .side-nav { display: flex; flex-direction: column; gap: 2px; }
        .side-link {
          display: flex; align-items: center; gap: 9px;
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
