import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../../components/ThemeToggle';

const ROLES = [
  { key: 'doctor', label: 'Doctor', icon: '🩺', desc: 'Patient records, vitals, alerts & reports', color: '#2952CC', features: ['Patient overview', 'Vital trends', 'Clinical reports'] },
  { key: 'nurse', label: 'Nurse', icon: '👩‍⚕️', desc: 'Live monitoring, alert response & medications', color: '#1E8E5A', features: ['Live monitoring', 'Alerts', 'Medications'] },
  { key: 'simulator', label: 'Simulator', icon: '🤖', desc: 'Device & vitals simulation controls', color: '#7C4DFF', features: ['Vital simulation', 'Device controls', 'Test data'] },
  { key: 'admin', label: 'Admin', icon: '🛡️', desc: 'Manage doctor & nurse accounts and assignments', color: '#7C3AED', features: ['Manage accounts', 'Assign nurse to doctor', 'System overview'] },
];

export default function RoleSelect() {
  const navigate = useNavigate();

  return (
    <div className="role-home">
      <header className="home-header">
        <a className="home-brand" href="/login" onClick={e => { e.preventDefault(); navigate('/login'); }}>
          <span className="brand-logo">❤</span>
          <span><strong>RPM</strong><small>Remote Patient Monitoring</small></span>
        </a>
        <nav className="home-nav" aria-label="Main navigation">
          <a href="#roles">Roles</a><a href="#about">About</a><a href="#contact">Support</a>
        </nav>
        <ThemeToggle />
      </header>

      <main>
        <section className="hero-section" id="about">
          <div className="hero-copy">
            <span className="eyebrow">REMOTE PATIENT MONITORING</span>
            <h1>Better care starts with <span>better monitoring.</span></h1>
            <p>Choose your role to access a secure, simple and intelligent RPM workspace.</p>
            <a className="hero-cta" href="#roles">Choose your role <span>↓</span></a>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="pulse-ring"><div className="pulse-core">❤</div></div>
            <div className="floating-stat stat-one">❤️ <b>98%</b><small>SpO₂</small></div>
            <div className="floating-stat stat-two">♥ <b>72</b><small>BPM</small></div>
          </div>
        </section>

        <section className="roles-section" id="roles">
          <div className="section-heading"><span className="eyebrow">GET STARTED</span><h2>Select your workspace</h2><p>Everything you need, designed around your role.</p></div>
          <div className="role-home-grid">
            {ROLES.map((role, index) => (
              <button key={role.key} className="role-home-card" style={{ '--accent': role.color, '--delay': `${index * 120}ms` }} onClick={() => navigate(`/login/${role.key}`)}>
                <div className="role-icon">{role.icon}</div>
                <div className="role-card-top"><span>0{index + 1}</span><span className="role-arrow">↗</span></div>
                <h3>{role.label}</h3><p>{role.desc}</p>
                <ul>{role.features.map(f => <li key={f}>✓ {f}</li>)}</ul>
                <span className="enter-role">Enter workspace →</span>
              </button>
            ))}
          </div>
        </section>
      </main>

      <footer className="home-footer" id="contact">
        <div><strong>❤ RPM System</strong><span>Remote Patient Monitoring Platform</span></div>
        <div className="footer-links"><a href="#about">About</a><a href="#roles">Roles</a><a href="#contact">Support</a></div>
        <span>© {new Date().getFullYear()} RPM System</span>
      </footer>
    </div>
  );
}
