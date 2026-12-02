import { useEffect, useRef, useState, useCallback } from 'react';
import { FileDown } from 'lucide-react';
import { getPatientCards, getRecentVitals, downloadPatientReportPdf } from '../../api/client';
import { startWebSocket } from '../../services/websocket';
import usePolling from '../../hooks/usePolling';
import VitalTrendChart from '../../components/VitalTrendChart';
import SensorStatusBadges from '../../components/SensorStatusBadges';
import { riskPillClass, timeAgo } from '../../utils/format';

export default function NurseLiveMonitoring() {
  const [patients, setPatients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [selectedVitals, setSelectedVitals] = useState([]);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const load = useCallback(async () => {
    const data = await getPatientCards();
    setPatients(data);
    setLastUpdated(new Date());
    // Stable identity (doesn't depend on `selected`) - avoids re-triggering
    // the effect below on every successful load.
    setSelected(prev => (prev || (data.length > 0 ? data[0].patientId : prev)));
  }, []);

  // Live readings arrive over the WebSocket; polling only backs up a dropped
  // socket. This keeps one source of truth for the numbers on screen.
  const liveTimer = useRef(null);
  const scheduleReload = useCallback(() => {
    clearTimeout(liveTimer.current);
    liveTimer.current = setTimeout(() => load(), 700);
  }, [load]);

  usePolling(load, 30000, autoRefresh);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const cleanup = startWebSocket({ onVital: scheduleReload, onAlert: scheduleReload });
    return () => {
      cleanup();
      clearTimeout(liveTimer.current);
    };
  }, [autoRefresh, scheduleReload]);

  useEffect(() => {
    if (!selected) return;
    getRecentVitals(selected).then(setSelectedVitals);
  }, [selected, patients]);

  const critical = patients.filter(p => p.healthStatus === 'Critical');
  const warning = patients.filter(p => p.healthStatus === 'Warning');
  const normal = patients.filter(p => p.healthStatus === 'Normal');
  const selectedPatient = patients.find(p => p.patientId === selected);

  const handleDownloadReport = async (e, patientId, patientName) => {
    e.stopPropagation();
    setDownloadingId(patientId);
    try {
      await downloadPatientReportPdf(patientId, patientName);
    } catch (err) {
      console.error('Unable to download report', err);
      alert('Could not generate the PDF report — please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Live Monitoring</h2>
          <div className="page-sub">Last updated {lastUpdated.toLocaleTimeString()}</div>
        </div>
        <label className="auto-toggle">
          <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} />
          Auto Refresh
        </label>
      </div>

      <div className="bed-grid">
        {patients.map(p => (
          <div key={p.patientId}
            className={'bed-card' + (p.patientId === selected ? ' selected' : '')}
            onClick={() => setSelected(p.patientId)}>
            <div className="bed-top">
              <span className="bed-no">Bed {p.bedNumber || '—'}</span>
              <span className={riskPillClass(p.healthStatus)}>{p.healthStatus}</span>
            </div>
            <div className="bed-name">{p.patientName}</div>
            <div className="bed-vitals">
              <span>♥ {p.latestVitals?.heartRate ?? '—'} bpm</span>
              <span>{p.latestVitals?.bloodPressure ?? '—'} mmHg</span>
              <span>{p.latestVitals?.oxygenLevel ?? '—'}% SpO2</span>
            </div>
            <div style={{ marginTop: 8 }}>
              <SensorStatusBadges patientId={p.patientId} compact />
            </div>
            <button className="bed-report-btn" disabled={downloadingId === p.patientId}
              onClick={(e) => handleDownloadReport(e, p.patientId, p.patientName)}>
              <FileDown size={12} /> {downloadingId === p.patientId ? 'Generating…' : 'PDF Report'}
            </button>
          </div>
        ))}
      </div>

      <div className="status-sections">
        <StatusSection title="Critical Patients" items={critical} className="critical" onSelect={setSelected} />
        <StatusSection title="Warning Patients" items={warning} className="warning" onSelect={setSelected} />
        <StatusSection title="Normal Patients" items={normal} className="normal" onSelect={setSelected} />
      </div>

      <div className="card lm-trend">
        <h4 style={{ padding: '14px 16px 4px' }}>Live Vital Trends {selectedPatient ? `— ${selectedPatient.patientName} (Bed ${selectedPatient.bedNumber})` : ''}</h4>
        <div className="trend-grid">
          <VitalTrendChart data={selectedVitals} dataKey="heartRate" color="#D93448" label="Heart Rate" unit="bpm" />
          <VitalTrendChart data={selectedVitals} dataKey="bloodGlucose" color="#2952CC" label="Glucose" unit="mg/dL" />
          <VitalTrendChart data={selectedVitals} dataKey="temperature" color="#C77E14" label="Temperature" unit="°F" />
          <VitalTrendChart data={selectedVitals} dataKey="oxygenLevel" color="#1E8E5A" label="SpO2" unit="%" />
        </div>
      </div>

      <style>{`
        .auto-toggle { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--text-muted); }
        .bed-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 12px;
          margin-bottom: 20px;
        }
        .bed-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 14px 16px;
          cursor: pointer;
        }
        .bed-card.selected { border-color: var(--nurse); box-shadow: 0 0 0 2px rgba(30,142,90,0.15); }
        .bed-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
        .bed-no { font-size: 11px; color: var(--text-dim); font-weight: 600; }
        .bed-name { font-weight: 600; font-size: 14px; margin-bottom: 8px; }
        .bed-vitals { display: flex; flex-direction: column; gap: 3px; font-size: 12px; color: var(--text-muted); }
        .bed-report-btn {
          display: flex; align-items: center; justify-content: center; gap: 5px;
          width: 100%; margin-top: 10px; padding: 6px 8px;
          background: transparent; border: 1px solid var(--border); border-radius: 6px;
          font-size: 11px; font-weight: 600; color: var(--text-muted);
        }
        .bed-report-btn:hover:not(:disabled) { border-color: var(--nurse); color: var(--nurse); }
        .bed-report-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .status-sections { display:grid; grid-template-columns:repeat(3,1fr); gap:14px; margin-bottom:16px; }
        .status-section { padding-bottom:8px; overflow:hidden; animation:fadeUp .5s ease both; }
        .status-section h4 { padding:14px 16px 10px; display:flex; justify-content:space-between; align-items:center; font-size:13px; }
        .status-section.critical h4{border-top:3px solid var(--critical)} .status-section.warning h4{border-top:3px solid var(--warning)} .status-section.normal h4{border-top:3px solid var(--normal)}
        .status-count{font-size:11px;padding:3px 8px;border-radius:99px}.critical .status-count{background:var(--critical-bg);color:var(--critical)}.warning .status-count{background:var(--warning-bg);color:var(--warning)}.normal .status-count{background:var(--normal-bg);color:var(--normal)}
        .status-empty{padding:24px 12px;text-align:center;color:var(--text-dim);font-size:11px}
        .lm-trend { padding-bottom: 10px; }
        .trend-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 6px 16px 12px; }
        @media(max-width:1050px){.status-sections{grid-template-columns:1fr}.trend-grid{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}

function StatusSection({ title, items, className, onSelect }) {
  return <div className={`card status-section ${className}`}><h4>{title}<span className="status-count">{items.length}</span></h4>{items.length ? <table><thead><tr><th>Patient</th><th>Bed</th><th>HR</th><th>SpO2</th></tr></thead><tbody>{items.map(p=><tr key={p.patientId} onClick={()=>onSelect(p.patientId)} style={{cursor:'pointer'}}><td style={{fontWeight:600}}>{p.patientName}</td><td>{p.bedNumber || '—'}</td><td className="mono">{p.latestVitals?.heartRate ?? '—'}</td><td className="mono">{p.latestVitals?.oxygenLevel ?? '—'}%</td></tr>)}</tbody></table> : <div className="status-empty">No {className} patients right now.</div>}</div>;
}
