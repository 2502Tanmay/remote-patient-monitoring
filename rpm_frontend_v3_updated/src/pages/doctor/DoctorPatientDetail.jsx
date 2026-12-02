import { useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FileDown } from 'lucide-react';
import {
  getPatient, getPatientCard, getRecentVitals, getVitalHistory,
  getPatientAlerts, getReportHistory, runRiskAssessment, getReminders, acknowledgeAlert,
  updatePatient, dischargePatient, readmitPatient, downloadPatientReportPdf,
} from '../../api/client';
import usePolling from '../../hooks/usePolling';
import VitalTrendChart from '../../components/VitalTrendChart';
import SensorStatusBadges from '../../components/SensorStatusBadges';
import { riskPillClass, severityPillClass, alertTypeLabel, formatDateTime, timeAgo } from '../../utils/format';

const TABS = ['Overview', 'Vitals', 'History', 'Alerts', 'Reports', 'Medications'];

export default function DoctorPatientDetail() {
  const { id } = useParams();
  const [tab, setTab] = useState('Overview');
  const [patient, setPatient] = useState(null);
  const [card, setCard] = useState(null);
  const [recentVitals, setRecentVitals] = useState([]);
  const [history, setHistory] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [reports, setReports] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [assessing, setAssessing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [downloadingReport, setDownloadingReport] = useState(false);

  const loadAll = useCallback(async () => {
    const [p, c, rv, h, a, rep, rem] = await Promise.all([
      getPatient(id), getPatientCard(id), getRecentVitals(id), getVitalHistory(id),
      getPatientAlerts(id), getReportHistory(id), getReminders(id),
    ]);
    setPatient(p); setCard(c); setRecentVitals(rv); setHistory(h);
    setAlerts(a); setReports(rep); setReminders(rem);
  }, [id]);

  usePolling(loadAll, 6000);

  const handleAssess = async () => {
    setAssessing(true);
    await runRiskAssessment(id);
    await loadAll();
    setAssessing(false);
  };

  const handleAck = async (alertId) => {
    await acknowledgeAlert(alertId);
    loadAll();
  };

  const handleStatusChange = async (nextStatus) => {
    setChangingStatus(true);
    try {
      if (nextStatus === 'DISCHARGED') await dischargePatient(id);
      else await readmitPatient(id);
      await loadAll();
    } catch (err) {
      console.error('Unable to change patient status', err);
      alert('Could not update patient status — see console for details.');
    } finally {
      setChangingStatus(false);
    }
  };

  const handleDischarge = () => handleStatusChange('DISCHARGED');

  const handleDownloadReport = async () => {
    setDownloadingReport(true);
    try {
      await downloadPatientReportPdf(patient.patientId, patient.patientName);
    } catch (err) {
      console.error('Unable to download report', err);
      alert('Could not generate the PDF report — please try again.');
    } finally {
      setDownloadingReport(false);
    }
  };

  const startEditing = () => {
    // Spread the FULL current patient object so fields the form doesn't
    // touch (name, age, gender, bed, status, riskLevel, deviceActive...)
    // aren't wiped out by the PUT — the backend does a full replace, not a patch.
    setEditForm({ ...patient });
    setEditing(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await updatePatient(id, editForm);
    setSaving(false);
    setEditing(false);
    loadAll();
  };

  if (!patient || !card) return <div>Loading…</div>;
  const v = card.latestVitals;

  return (
    <div>
      <Link to="/doctor/patients" style={{ fontSize: 12, color: 'var(--doctor)' }}>← Back to Patients</Link>

      <div className="page-header" style={{ marginTop: 10 }}>
        <div>
          <h2>{patient.patientName}</h2>
          <div className="page-sub">
            {patient.patientId} · {patient.age}y · {patient.gender} · Bed {patient.bedNumber || '—'}
          </div>
        </div>
        <div className="patient-actions">
          <span className={riskPillClass(card.healthStatus)} style={{ fontSize: 13, padding: '5px 14px' }}>
            {card.healthStatus}
          </span>
          <button className="btn btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 5 }}
            disabled={downloadingReport} onClick={handleDownloadReport}>
            <FileDown size={14} /> {downloadingReport ? 'Generating…' : 'PDF Report'}
          </button>
          <select className="status-select" value={patient.status || 'ACTIVE'} disabled={changingStatus}
            onChange={e => handleStatusChange(e.target.value)}>
            <option value="ACTIVE">Active</option>
            <option value="DISCHARGED">Discharged</option>
          </select>
          {patient.status !== 'DISCHARGED' && (
            <button className="btn btn-danger btn-sm" disabled={changingStatus} onClick={handleDischarge}>
              {changingStatus ? 'Discharging…' : 'Discharge'}
            </button>
          )}
        </div>
      </div>

      <div className="card sensor-status-card">
        <div className="sensor-status-label">Sensor Status</div>
        <SensorStatusBadges patientId={patient.patientId} />
      </div>

      <div className="tabs">
        {TABS.map(t => (
          <button key={t} className={'tab' + (tab === t ? ' active' : '')} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="ov-grid">
          <div className="card ov-info">
            <div className="ov-info-header">
              <h4>Patient Info</h4>
              {!editing && <button className="btn btn-sm" onClick={startEditing}>Edit</button>}
            </div>

            {!editing ? (
              <>
                <InfoRow label="Blood Group" value={patient.bloodGroup} />
                <InfoRow label="Phone" value={patient.phone} />
                <InfoRow label="Address" value={patient.address} />
                <InfoRow label="Disease" value={patient.diseaseType} />
                <InfoRow label="Assigned Doctor" value={patient.assignedDoctor} />
              </>
            ) : (
              <form className="edit-form" onSubmit={handleSaveEdit}>
                <label className="lbl">Blood Group</label>
                <input value={editForm.bloodGroup || ''} placeholder="e.g. O+"
                  onChange={e => setEditForm({ ...editForm, bloodGroup: e.target.value })} />

                <label className="lbl">Phone</label>
                <input value={editForm.phone || ''} placeholder="e.g. 9876543210"
                  onChange={e => setEditForm({ ...editForm, phone: e.target.value })} />

                <label className="lbl">Address</label>
                <input value={editForm.address || ''} placeholder="e.g. Pune, India"
                  onChange={e => setEditForm({ ...editForm, address: e.target.value })} />

                <label className="lbl">Disease</label>
                <input value={editForm.diseaseType || ''} placeholder="e.g. Hypertension"
                  onChange={e => setEditForm({ ...editForm, diseaseType: e.target.value })} />

                <label className="lbl">Assigned Doctor</label>
                <input value={editForm.assignedDoctor || ''} placeholder="e.g. Dr. John Smith"
                  onChange={e => setEditForm({ ...editForm, assignedDoctor: e.target.value })} />

                <div className="edit-actions">
                  <button type="button" className="btn btn-sm" onClick={() => setEditing(false)}>Cancel</button>
                  <button className="btn btn-sm" style={{ background: 'var(--doctor)', color: '#fff', border: 'none' }} disabled={saving}>
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </form>
            )}
          </div>
          <div className="card ov-vitals">
            <h4 style={{ marginBottom: 12 }}>Latest Vitals</h4>
            <div className="vital-mini-grid">
              <MiniVital label="Heart Rate" value={v?.heartRate} unit="bpm" />
              <MiniVital label="Blood Pressure" value={v?.bloodPressure} unit="mmHg" />
              <MiniVital label="Temperature" value={v?.temperature} unit="°F" />
              <MiniVital label="SpO2" value={v?.oxygenLevel} unit="%" />
              <MiniVital label="Resp. Rate" value={v?.respiratoryRate} unit="/min" />
              <MiniVital label="Glucose" value={v?.bloodGlucose} unit="mg/dL" />
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 10 }}>
              Last reading {v?.recordedAt ? timeAgo(v.recordedAt) : '—'}
            </div>
          </div>
        </div>
      )}

      {tab === 'Vitals' && (
        <div className="card" style={{ padding: 18 }}>
          <div className="chart-grid">
            <VitalTrendChart data={recentVitals} dataKey="heartRate" color="#D93448" label="Heart Rate" unit="bpm" />
            <VitalTrendChart data={recentVitals} dataKey="oxygenLevel" color="#2952CC" label="SpO2" unit="%" />
            <VitalTrendChart data={recentVitals} dataKey="temperature" color="#C77E14" label="Temperature" unit="°F" />
            <VitalTrendChart data={recentVitals} dataKey="bloodGlucose" color="#1E8E5A" label="Glucose" unit="mg/dL" />
          </div>
        </div>
      )}

      {tab === 'History' && (
        <div className="card">
          <table>
            <thead>
              <tr><th>Time</th><th>HR</th><th>BP</th><th>SpO2</th><th>Temp</th><th>Resp</th><th>Glucose</th></tr>
            </thead>
            <tbody>
              {history.map(h => (
                <tr key={h.id}>
                  <td>{formatDateTime(h.recordedAt)}</td>
                  <td className="mono">{h.heartRate}</td>
                  <td className="mono">{h.bloodPressure}</td>
                  <td className="mono">{h.oxygenLevel}%</td>
                  <td className="mono">{h.temperature}°F</td>
                  <td className="mono">{h.respiratoryRate}</td>
                  <td className="mono">{h.bloodGlucose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Alerts' && (
        <div className="card">
          <table>
            <thead><tr><th>Time</th><th>Type</th><th>Severity</th><th>Message</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {alerts.map(a => (
                <tr key={a.id}>
                  <td>{formatDateTime(a.createdAt)}</td>
                  <td>{alertTypeLabel(a.alertType)}</td>
                  <td><span className={severityPillClass(a.severity)}>{a.severity}</span></td>
                  <td>{a.message}</td>
                  <td>{a.acknowledged ? <span className="pill pill-normal">Acknowledged</span> : <span className="pill pill-warning">New</span>}</td>
                  <td>
                    {!a.acknowledged && (
                      <button className="btn btn-sm" onClick={() => handleAck(a.id)}>Acknowledge</button>
                    )}
                  </td>
                </tr>
              ))}
              {alerts.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 24 }}>No alerts.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Reports' && (
        <div>
          <button className="btn btn-primary" style={{ background: 'var(--doctor)', marginBottom: 14 }}
            onClick={handleAssess} disabled={assessing}>
            {assessing ? 'Assessing…' : 'Run Risk Assessment'}
          </button>
          <div className="card">
            <table>
              <thead><tr><th>Generated</th><th>Risk Level</th><th>HR Trend</th><th>Recommendation</th></tr></thead>
              <tbody>
                {reports.map(r => (
                  <tr key={r.id}>
                    <td>{formatDateTime(r.generatedAt)}</td>
                    <td><span className={riskPillClass(r.riskLevel === 'High' ? 'Critical' : r.riskLevel === 'Medium' ? 'Warning' : 'Normal')}>{r.riskLevel}</span></td>
                    <td className="mono">{r.heartRateTrend > 0 ? '+' : ''}{r.heartRateTrend}%</td>
                    <td>{r.recommendation}</td>
                  </tr>
                ))}
                {reports.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 24 }}>No reports yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'Medications' && (
        <div className="card">
          <table>
            <thead><tr><th>Medication / Type</th><th>Time</th><th>Message</th><th>Status</th></tr></thead>
            <tbody>
              {reminders.map(r => (
                <tr key={r.id}>
                  <td>{r.medicationName} <span className="pill pill-muted" style={{ marginLeft: 6 }}>{r.reminderType}</span></td>
                  <td>{formatDateTime(r.reminderTime)}</td>
                  <td>{r.message}</td>
                  <td>{r.completed ? <span className="pill pill-normal">Done</span> : <span className="pill pill-warning">Pending</span>}</td>
                </tr>
              ))}
              {reminders.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 24 }}>No reminders.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <style>{`
        .patient-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; justify-content:flex-end; }
        .sensor-status-card { display: flex; align-items: center; gap: 14px; padding: 12px 18px; margin-bottom: 16px; flex-wrap: wrap; }
        .sensor-status-label { font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
        .status-select { border:1px solid var(--border); background:var(--surface); color:var(--text); border-radius:7px; padding:6px 9px; font-size:12px; }
        .tabs { display: flex; gap: 4px; margin: 18px 0 16px; border-bottom: 1px solid var(--border); }
        .tab {
          border: none; background: none; padding: 9px 14px; font-size: 13px; font-weight: 500;
          color: var(--text-muted); border-bottom: 2px solid transparent; margin-bottom: -1px;
        }
        .tab:hover { color: var(--text); }
        .tab.active { color: var(--doctor); border-bottom-color: var(--doctor); }
        .ov-grid { display: grid; grid-template-columns: 1fr 1.4fr; gap: 14px; }
        .ov-info, .ov-vitals { padding: 18px; }
        .ov-info-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
        .edit-form { display: flex; flex-direction: column; gap: 4px; }
        .edit-form .lbl { font-size: 11px; color: var(--text-muted); font-weight: 600; margin-top: 8px; }
        .edit-form input {
          padding: 7px 10px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px;
        }
        .edit-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
        .vital-mini-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
        .chart-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
      `}</style>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13, borderBottom: '1px solid var(--border)' }}>
      <span style={{ color: 'var(--text-muted)' }}>{label}</span>
      <span>{value || '—'}</span>
    </div>
  );
}

function MiniVital({ label, value, unit }) {
  return (
    <div>
      <div style={{ fontSize: 10.5, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>{label}</div>
      <div className="mono" style={{ fontSize: 18, fontWeight: 600 }}>
        {value ?? '—'} <span style={{ fontSize: 11, color: 'var(--text-dim)', fontWeight: 400 }}>{unit}</span>
      </div>
    </div>
  );
}
