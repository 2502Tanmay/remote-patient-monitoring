import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { triggerEmergencyEvent, triggerCustomEvent } from '../../api/client';
import { useSimulator } from '../../simulator/SimulatorContext';

const EMERGENCY_EVENTS = [
  { key: 'HIGH_HEART_RATE', label: 'High Heart Rate', color: '#D93448' },
  { key: 'LOW_OXYGEN', label: 'Low Oxygen', color: '#2952CC' },
  { key: 'HIGH_BLOOD_PRESSURE', label: 'High Blood Pressure', color: '#C77E14' },
  { key: 'FEVER', label: 'Fever', color: '#E08A00' },
  { key: 'HIGH_GLUCOSE', label: 'High Glucose', color: '#7C4DDB' },
  { key: 'DEVICE_OFFLINE', label: 'Device Offline', color: '#6B7690' },
];

const CUSTOM_PARAMS = ['Heart Rate', 'Blood Pressure (Systolic)', 'Temperature', 'SpO2', 'Respiratory Rate', 'Glucose'];

export default function SimulatorEmergencyEvents() {
  const { patients, selectedId, setSelectedId, refresh, pushLog } = useSimulator();
  const [customParam, setCustomParam] = useState(CUSTOM_PARAMS[0]);
  const [customValue, setCustomValue] = useState(100);

  const selectedPatient = patients.find(p => p.patientId === selectedId);

  const handleEmergency = async (eventType) => {
    if (!selectedId) return;
    await triggerEmergencyEvent(selectedId, eventType);
    pushLog(`Triggered ${eventType.replace('_', ' ')} for ${selectedPatient?.patientName || selectedId}`, 'warning');
    refresh();
  };

  const handleCustomEvent = async () => {
    if (!selectedId) return;
    await triggerCustomEvent(selectedId, customParam, parseFloat(customValue));
    pushLog(`Set ${customParam} to ${customValue} for ${selectedPatient?.patientName || selectedId}`, 'warning');
    refresh();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Emergency Event Generator</h2>
          <div className="page-sub">Force a specific alert condition instantly to test the monitoring pipeline</div>
        </div>
        <select value={selectedId} onChange={e => setSelectedId(e.target.value)} className="select-full" style={{ width: 260 }}>
          {patients.map(p => <option key={p.patientId} value={p.patientId}>{p.patientName} ({p.patientId})</option>)}
        </select>
      </div>

      <div className="card panel" style={{ maxWidth: 560 }}>
        <h4><AlertTriangle size={16} /> Preset Events</h4>
        <div className="emergency-grid">
          {EMERGENCY_EVENTS.map(ev => (
            <button key={ev.key} className="emergency-btn" style={{ background: ev.color }}
              disabled={!selectedId} onClick={() => handleEmergency(ev.key)}>
              {ev.label}
            </button>
          ))}
        </div>

        <div className="custom-event">
          <div className="lbl">Custom Event</div>
          <div className="row2">
            <select value={customParam} onChange={e => setCustomParam(e.target.value)}>
              {CUSTOM_PARAMS.map(p => <option key={p}>{p}</option>)}
            </select>
            <input type="number" value={customValue} onChange={e => setCustomValue(e.target.value)} />
          </div>
          <button className="btn" style={{ background: 'var(--sim)', color: '#fff', width: '100%', marginTop: 8 }}
            disabled={!selectedId} onClick={handleCustomEvent}>
            Generate Event
          </button>
        </div>
      </div>

      <style>{`
        .panel { padding: 18px; }
        .panel h4 { margin-bottom: 14px; display: flex; align-items: center; gap: 6px; }
        .select-full { padding: 8px 10px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
        .lbl { font-size: 11.5px; color: var(--text-muted); margin-bottom: 6px; font-weight: 600; }
        .row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .emergency-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px; }
        .emergency-btn { border: none; color: #fff; border-radius: 6px; padding: 10px 6px; font-size: 12px; font-weight: 600; }
        .emergency-btn:disabled { opacity: 0.4; }
        .custom-event { border-top: 1px solid var(--border); padding-top: 14px; }
        .custom-event select, .custom-event input { padding: 8px 10px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
      `}</style>
    </div>
  );
}
