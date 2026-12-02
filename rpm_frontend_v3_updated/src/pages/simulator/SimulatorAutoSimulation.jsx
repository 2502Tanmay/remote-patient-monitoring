import { useState } from 'react';
import { Zap, PlayCircle } from 'lucide-react';
import { generateAllVitals } from '../../api/client';
import { useSimulator } from '../../simulator/SimulatorContext';

function StatusCard({ title, value, icon, className }) {
  return (
    <div className={`sim-health-card ${className}`}>
      <div className="sim-health-icon">{icon}</div>
      <div><small>{title} Patients</small><strong>{value}</strong></div>
    </div>
  );
}

export default function SimulatorAutoSimulation() {
  const { patients, status, refresh, pushLog } = useSimulator();
  const [generating, setGenerating] = useState(false);

  const handleGenerateAll = async () => {
    setGenerating(true);
    try {
      await generateAllVitals();
      pushLog(`Generated a new reading for all ${patients.length} patients`);
      refresh();
    } finally {
      setGenerating(false);
    }
  };

  const counts = {
    Critical: patients.filter(p => p.healthStatus === 'Critical').length,
    Warning: patients.filter(p => p.healthStatus === 'Warning').length,
    Normal: patients.filter(p => p.healthStatus === 'Normal').length,
  };

  return (
    <div>
      <div className="sim-hero">
        <div>
          <span className="sim-eyebrow">RPM DEVICE LAB</span>
          <h1>Simulate. Stress-test. <span>Monitor.</span></h1>
          <p>
            The background simulator automatically generates a new reading for every active patient every 4 seconds,
            pulled gently back toward a healthy baseline so Critical/Warning spikes stay realistic and rare
            (~4% chance per tick) instead of dominating. Current status: <b>{status}</b>.
          </p>
        </div>
        <div className="sim-orb"><span>⚡</span><small>LIVE<br/>SIGNAL</small></div>
      </div>

      <div className="sim-status-cards">
        <StatusCard title="Critical" value={counts.Critical} icon="🚨" className="critical" />
        <StatusCard title="Warning" value={counts.Warning} icon="⚠️" className="warning" />
        <StatusCard title="Normal" value={counts.Normal} icon="✓" className="normal" />
      </div>

      <div className="card panel">
        <h4><PlayCircle size={16} /> Run One Manual Tick</h4>
        <p className="panel-note">
          Generates one new reading right now for every active, online patient — the same thing the automatic
          4-second timer does, without waiting for it.
        </p>
        <button className="btn" style={{ background: 'var(--sim)', color: '#fff', display: 'flex', alignItems: 'center', gap: 6 }}
          onClick={handleGenerateAll} disabled={generating}>
          <Zap size={14} /> {generating ? 'Generating…' : `Generate Vitals For All ${patients.length} Patients`}
        </button>
      </div>

      <style>{`
        .sim-hero { display:flex; justify-content:space-between; align-items:center; gap:30px; padding:30px; margin-bottom:18px; border-radius:20px; color:#fff; background:radial-gradient(circle at 85% 30%, rgba(255,255,255,.18), transparent 25%), linear-gradient(135deg,#101A30,#2952CC 65%,#1E8E5A); overflow:hidden; position:relative; animation:simHero .7s ease both; }
        .sim-eyebrow{font-size:10px;letter-spacing:.2em;opacity:.7;font-weight:800}
        .sim-hero h1{font-size:clamp(28px,4vw,48px);margin:8px 0}
        .sim-hero h1 span{color:#9dffcf}
        .sim-hero p{max-width:650px;line-height:1.6;opacity:.82;margin:0;font-size:13px}
        .sim-orb{width:150px;height:150px;border-radius:50%;border:1px solid rgba(255,255,255,.35);display:grid;place-items:center;align-content:center;flex:none;box-shadow:0 0 0 25px rgba(255,255,255,.04);animation:simPulse 3s infinite}
        .sim-orb span{font-size:40px}
        .sim-orb small{text-align:center;letter-spacing:.15em;opacity:.75}
        .sim-status-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:18px}
        .sim-health-card{padding:18px;border:1px solid var(--border);border-radius:16px;background:var(--surface);display:flex;align-items:center;gap:14px;animation:fadeUp .5s ease both;transition:transform .2s}
        .sim-health-card:hover{transform:translateY(-5px)}
        .sim-health-icon{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;font-size:22px}
        .sim-health-card.critical{border-top:3px solid var(--critical)}
        .sim-health-card.warning{border-top:3px solid var(--warning)}
        .sim-health-card.normal{border-top:3px solid var(--normal)}
        .sim-health-card.critical .sim-health-icon{background:var(--critical-bg)}
        .sim-health-card.warning .sim-health-icon{background:var(--warning-bg)}
        .sim-health-card.normal .sim-health-icon{background:var(--normal-bg)}
        .sim-health-card small{color:var(--text-muted);font-size:11px}
        .sim-health-card strong{display:block;font-size:26px;margin-top:2px}
        .panel { padding: 18px; }
        .panel h4 { margin-bottom: 8px; display: flex; align-items: center; gap: 6px; }
        .panel-note { font-size: 12.5px; color: var(--text-muted); margin-bottom: 14px; max-width: 520px; }
        @keyframes simHero{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        @keyframes simPulse{0%,100%{transform:scale(.96);box-shadow:0 0 0 25px rgba(255,255,255,.04)}50%{transform:scale(1.04);box-shadow:0 0 0 38px rgba(255,255,255,.07)}}
        @media(max-width:850px){.sim-hero{padding:24px}.sim-orb{width:110px;height:110px}.sim-status-cards{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}
