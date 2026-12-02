import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Activity, PlayCircle, AlertTriangle, Cpu, ScrollText, Bot } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../auth/AuthContext';
import { SimulatorProvider } from '../simulator/SimulatorContext';
import SimTopBar from '../components/SimTopBar';

const links = [
  { to: '/simulator', label: 'Generate Vitals', end: true, icon: Activity },
  { to: '/simulator/auto-simulation', label: 'Auto Simulation', icon: PlayCircle },
  { to: '/simulator/emergency-events', label: 'Emergency Events', icon: AlertTriangle },
  { to: '/simulator/device-status', label: 'Device Status', icon: Cpu },
  { to: '/simulator/logs', label: 'Logs', icon: ScrollText },
];

export default function SimulatorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login/simulator');
  };

  return (
    <SimulatorProvider>
      <div className="app-shell">
        <aside className="side side-sim">
          <div className="side-brand">
            <div className="brand-avatar"><Bot size={18} /></div>
            <div>
              <div className="brand-name">{user?.fullName || 'Simulator'}</div>
              <div className="brand-role">Data Simulator</div>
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
            <div className="side-footer">RPM System — Simulation Dashboard<br/>Publishing vitals via HiveMQ (MQTT)</div>
          </div>
        </aside>
        <div className="main-panel">
          <SimTopBar />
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
          .side-sim { background: linear-gradient(160deg, #101A30, #1B2A4A); color: #fff; }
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
    </SimulatorProvider>
  );
}
