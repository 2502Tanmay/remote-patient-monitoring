import { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getDashboardSummary, getPatientCards, getAllAlerts, acknowledgeAlert } from '../../api/client';
import { startWebSocket } from '../../services/websocket';
import usePolling from '../../hooks/usePolling';
import { BellRing, CheckCircle2, ExternalLink } from 'lucide-react';
import StatCard from '../../components/StatCard';
import { riskPillClass, alertTypeLabel, formatDateTime } from '../../utils/format';

export default function DoctorOverview() {
  const [summary, setSummary] = useState(null);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liveAlerts, setLiveAlerts] = useState([]);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    const [s, p, a] = await Promise.all([getDashboardSummary(), getPatientCards(), getAllAlerts({})]);
    setSummary(s);
    setPatients(p);
    setLiveAlerts((a || []).filter(x => ['CRITICAL', 'WARNING'].includes(String(x.severity).toUpperCase())).slice(0, 12));
    setLoading(false);
  }, []);

  // The WebSocket is the primary source of live updates; polling is only a
  // slow safety net in case the socket is down.
  const reloadTimer = useRef(null);
  const scheduleReload = useCallback(() => {
    clearTimeout(reloadTimer.current);
    reloadTimer.current = setTimeout(() => load(), 600);
  }, [load]);

  usePolling(load, 30000);

  useEffect(() => {
    const cleanup = startWebSocket({
      onVital: scheduleReload,
      onAlert: (incoming) => {
        const severity = String(incoming?.severity || '').toUpperCase();
        if (!['CRITICAL', 'WARNING'].includes(severity)) return;
        setLiveAlerts(current => {
          const merged = [incoming, ...current.filter(a => String(a.id) !== String(incoming.id))];
          return merged.slice(0, 12);
        });
        scheduleReload();
      },
    });
    return () => {
      cleanup();
      clearTimeout(reloadTimer.current);
    };
  }, [scheduleReload]);

  const handleAcknowledge = async (id) => {
    try {
      await acknowledgeAlert(id);
      setLiveAlerts(current => current.map(a => String(a.id) === String(id) ? { ...a, acknowledged: true, status: 'ACKNOWLEDGED' } : a));
    } catch (e) {
      console.error('Unable to acknowledge alert', e);
    }
  };

  if (loading) return <div>Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Overview</h2>
          <div className="page-sub">Live snapshot across all monitored patients</div>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard label="Total Patients" value={summary.totalPatients} />
        <StatCard label="Critical Patients" value={summary.criticalPatients} accent="var(--critical)" />
        <StatCard label="Stable Patients" value={summary.stablePatients} accent="var(--normal)" />
        <StatCard label="Active Devices" value={summary.activeDevices} accent="var(--doctor)" />
        <StatCard label="Today's Alerts" value={summary.todaysAlerts} accent="var(--warning)" />
        <StatCard label="High Risk Patients" value={summary.highRiskPatients} accent="var(--critical)" />
      </div>

      <div className="stat-grid" style={{ marginTop: 12 }}>
        <StatCard label="Avg Heart Rate" value={summary.avgHeartRate} unit="bpm" />
        <StatCard label="Avg Blood Pressure" value={summary.avgBloodPressure} unit="mmHg" />
        <StatCard label="Avg Oxygen Level" value={summary.avgOxygenLevel} unit="%" />
      </div>

      <div className="analytics-grid">
        <div className="card analytics-card">
          <div className="analytics-head"><h3>Patient Risk Distribution</h3><span>Live</span></div>
          <div className="risk-circles">
            <RiskCircle label="Critical" value={summary.criticalPatients} total={Math.max(summary.totalPatients, 1)} className="critical" />
            <RiskCircle label="Warning" value={Math.max(0, summary.totalPatients - summary.criticalPatients - summary.stablePatients)} total={Math.max(summary.totalPatients, 1)} className="warning" />
            <RiskCircle label="Normal" value={summary.stablePatients} total={Math.max(summary.totalPatients, 1)} className="normal" />
          </div>
        </div>
        <div className="card analytics-card">
          <div className="analytics-head"><h3>Monitoring Metrics</h3><span>Today</span></div>
          <MetricBar label="Active Devices" value={summary.activeDevices} total={Math.max(summary.totalPatients, 1)} />
          <MetricBar label="High Risk" value={summary.highRiskPatients} total={Math.max(summary.totalPatients, 1)} />
          <MetricBar label="Today's Alerts" value={summary.todaysAlerts} total={Math.max(summary.totalPatients * 2, 1)} />
          <MetricBar label="Stable Patients" value={summary.stablePatients} total={Math.max(summary.totalPatients, 1)} />
        </div>
      </div>

      <div className="section-title alert-section-title">
        <div>
          <h3>Live Alerts</h3>
          <span>Newest critical and warning alerts appear here automatically</span>
        </div>
        <button className="view-all-alerts" onClick={() => navigate('/doctor/alerts')}>View all alerts <ExternalLink size={13} /></button>
      </div>

      {liveAlerts.length > 0 ? (
        <div className="doctor-alert-grid">
          {liveAlerts.map(a => {
            const critical = String(a.severity).toUpperCase() === 'CRITICAL';
            const acknowledged = Boolean(a.acknowledged) || String(a.status || '').toUpperCase() === 'ACKNOWLEDGED';
            return (
              <div key={a.id || `${a.patientId}-${a.createdAt}-${a.alertType}`} className={`doctor-alert-card ${critical ? 'critical' : 'warning'} ${acknowledged ? 'acknowledged' : ''}`}>
                <div className="doctor-alert-top">
                  <div className="doctor-alert-severity"><BellRing size={15} /> {String(a.severity).toUpperCase()}</div>
                  <span className="doctor-alert-status">{acknowledged ? 'ACKNOWLEDGED' : 'ACTIVE'}</span>
                </div>
                <h4>{alertTypeLabel(a.alertType) || 'Clinical Alert'}</h4>
                <p>{a.message || 'Abnormal vital sign detected.'}</p>
                <div className="doctor-alert-meta"><span>Patient: <b>{a.patientId || '—'}</b></span><span>{formatDateTime(a.createdAt)}</span></div>
                <div className="doctor-alert-actions">
                  <button className="view-patient-btn" onClick={() => navigate(`/doctor/patients/${a.patientId}`)}>View Patient</button>
                  {!acknowledged && a.id != null && <button className="ack-btn" onClick={() => handleAcknowledge(a.id)}><CheckCircle2 size={14} /> Acknowledge</button>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card alert-empty">No critical or warning alerts yet. New alerts will appear here in real time.</div>
      )}

      <h3 className="section-title">All Patients</h3>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Patient Name</th>
              <th>ID</th>
              <th>Age / Gender</th>
              <th>HR</th>
              <th>BP</th>
              <th>SpO2</th>
              <th>Risk</th>
              <th>Last Reading</th>
            </tr>
          </thead>
          <tbody>
            {patients.map(p => (
              <tr key={p.patientId} style={{ cursor: 'pointer' }}>
                <td>
                  <Link to={`/doctor/patients/${p.patientId}`} style={{ fontWeight: 600, color: 'var(--doctor)' }}>
                    {p.patientName}
                  </Link>
                </td>
                <td className="mono">{p.patientId}</td>
                <td>{p.age} / {p.gender}</td>
                <td className="mono">{p.latestVitals?.heartRate ?? '—'}</td>
                <td className="mono">{p.latestVitals?.bloodPressure ?? '—'}</td>
                <td className="mono">{p.latestVitals?.oxygenLevel ?? '—'}%</td>
                <td><span className={riskPillClass(p.healthStatus)}>{p.healthStatus}</span></td>
                <td style={{ color: 'var(--text-dim)', fontSize: 12 }}>
                  {p.latestVitals?.recordedAt ? new Date(p.latestVitals.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <style>{`
        .stat-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        .section-title { font-size: 15px; margin: 28px 0 12px; color: var(--text); }
        .analytics-grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-top:22px; }
        .analytics-card { padding:18px; min-height:260px; }
        .analytics-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; }
        .analytics-head h3 { font-size:14px; }.analytics-head span { font-size:10px; color:var(--text-dim); }
        .risk-circles { display:flex; justify-content:space-around; align-items:center; height:190px; }
        .risk-circle-wrap { display:flex; flex-direction:column; align-items:center; gap:10px; font-size:11px; color:var(--text-muted); }
        .risk-circle { --pct:0%; width:105px; height:105px; border-radius:50%; display:grid; place-items:center; background:conic-gradient(var(--circle-color) var(--pct), var(--border) 0); position:relative; animation:circleIn .8s ease both; }
        .risk-circle::after { content:''; position:absolute; inset:9px; border-radius:50%; background:var(--surface); }.risk-circle > div { position:relative; z-index:1; text-align:center; display:flex; flex-direction:column; }.risk-circle strong { font-size:22px; color:var(--text); }.risk-circle small { font-size:9px; color:var(--text-dim); }.risk-circle.critical{--circle-color:var(--critical)}.risk-circle.warning{--circle-color:var(--warning)}.risk-circle.normal{--circle-color:var(--normal)}
        .metric-bar { margin:16px 0; }.metric-bar > div:first-child { display:flex; justify-content:space-between; font-size:12px; color:var(--text-muted); margin-bottom:7px; }.metric-bar b{color:var(--text)}.bar-track{height:9px;background:var(--border);border-radius:99px;overflow:hidden}.bar-track span{display:block;height:100%;background:linear-gradient(90deg,var(--doctor),#6b8cff);border-radius:99px;animation:barIn .8s ease both}.stat-grid + .analytics-grid { margin-top:22px; }

        .alert-section-title { display:flex; justify-content:space-between; align-items:center; gap:16px; margin-top:30px; }
        .alert-section-title > div:first-child { min-width:0; }
        .alert-section-title h3 { margin:0; font-size:15px; color:var(--text); }
        .alert-section-title span { display:block; margin-top:4px; font-size:11px; color:var(--text-dim); font-weight:400; }
        .view-all-alerts { display:flex; align-items:center; gap:6px; border:1px solid var(--border); background:var(--surface); color:var(--doctor); padding:8px 11px; border-radius:8px; font-size:11px; font-weight:700; cursor:pointer; white-space:nowrap; }
        .view-all-alerts:hover { background:var(--page-bg); }
        .doctor-alert-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:14px; }
        .doctor-alert-card { position:relative; overflow:hidden; background:var(--surface); border:1px solid var(--border); border-left:5px solid var(--warning); border-radius:12px; padding:17px 18px; box-shadow:0 5px 18px rgba(20,30,60,.05); transition:transform .2s, box-shadow .2s; }
        .doctor-alert-card:hover { transform:translateY(-2px); box-shadow:0 10px 28px rgba(20,30,60,.09); }
        .doctor-alert-card.critical { border-left-color:var(--critical); }
        .doctor-alert-card.acknowledged { opacity:.72; }
        .doctor-alert-top { display:flex; justify-content:space-between; align-items:center; gap:10px; }
        .doctor-alert-severity { display:flex; align-items:center; gap:7px; font-size:11px; font-weight:850; letter-spacing:.04em; color:var(--warning); }
        .doctor-alert-card.critical .doctor-alert-severity { color:var(--critical); }
        .doctor-alert-status { font-size:9px; font-weight:800; color:var(--text-dim); }
        .doctor-alert-card h4 { margin:13px 0 5px; font-size:16px; color:var(--text); text-transform:capitalize; }
        .doctor-alert-card p { margin:0; min-height:34px; color:var(--text-muted); font-size:12px; line-height:1.5; }
        .doctor-alert-meta { display:flex; justify-content:space-between; gap:12px; margin-top:13px; padding-top:11px; border-top:1px solid var(--border); color:var(--text-dim); font-size:10.5px; }
        .doctor-alert-meta b { color:var(--text); }
        .doctor-alert-actions { display:flex; align-items:center; gap:9px; margin-top:13px; }
        .view-patient-btn { border:0; background:var(--doctor); color:#fff; padding:8px 13px; border-radius:7px; font-size:11px; font-weight:750; cursor:pointer; }
        .ack-btn { display:flex; align-items:center; gap:5px; border:0; background:transparent; color:var(--text-muted); padding:7px 5px; font-size:11px; cursor:pointer; }
        .ack-btn:hover { color:var(--doctor); }
        .alert-empty { padding:24px; text-align:center; color:var(--text-dim); font-size:12px; }
        @keyframes circleIn{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}} @keyframes barIn{from{width:0!important}to{}}
        @media(max-width:800px){.analytics-grid{grid-template-columns:1fr}.doctor-alert-grid{grid-template-columns:1fr}.alert-section-title{align-items:flex-start}.risk-circles{height:auto;gap:10px}.risk-circle{width:90px;height:90px}}
      `}</style>
    </div>
  );
}

function RiskCircle({ label, value, total, className }) {
  const pct = Math.min(100, Math.round((Number(value || 0) / total) * 100));
  return <div className="risk-circle-wrap"><div className={`risk-circle ${className}`} style={{ '--pct': `${pct}%` }}><div><strong>{value}</strong><small>{pct}%</small></div></div><span>{label}</span></div>;
}

function MetricBar({ label, value, total }) {
  const pct = Math.min(100, Math.round((Number(value || 0) / total) * 100));
  return <div className="metric-bar"><div><span>{label}</span><b>{value}</b></div><div className="bar-track"><span style={{ width: `${pct}%` }} /></div></div>;
}
