import { useState } from 'react';
import { Send, CheckCircle2, AlertTriangle, AlertOctagon } from 'lucide-react';
import { postVitals, generateNormalVitalsFor, generateWarningVitalsFor, generateCriticalVitalsFor } from '../../api/client';
import { useSimulator } from '../../simulator/SimulatorContext';
import SliderRow from '../../components/SliderRow';

const PRESETS = {
  normal: { label: 'Fetch Normal Vitals', fn: generateNormalVitalsFor, icon: CheckCircle2, color: 'var(--normal)', logNote: 'a healthy baseline' },
  warning: { label: 'Fetch Warning Vitals', fn: generateWarningVitalsFor, icon: AlertTriangle, color: 'var(--warning)', logNote: 'a warning-level' },
  critical: { label: 'Fetch Critical Vitals', fn: generateCriticalVitalsFor, icon: AlertOctagon, color: 'var(--critical)', logNote: 'a critical-level' },
};

export default function SimulatorGenerateVitals() {
  const { patients, selectedId, setSelectedId, mqttStatus, refresh, pushLog } = useSimulator();
  const [sliders, setSliders] = useState({
    heartRate: 78, systolic: 120, diastolic: 80, temperature: 98.6, oxygenLevel: 98, respiratoryRate: 16, bloodGlucose: 100,
  });
  const [lastSent, setLastSent] = useState(null);
  const [fetchingPreset, setFetchingPreset] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const selectedPatient = patients.find(p => p.patientId === selectedId);

  const handleSendVitals = async () => {
    if (!selectedId) return;
    setSending(true);
    setError('');
    try {
      await postVitals({
        patientId: selectedId,
        heartRate: sliders.heartRate,
        bloodPressure: `${sliders.systolic}/${sliders.diastolic}`,
        temperature: sliders.temperature,
        oxygenLevel: sliders.oxygenLevel,
        respiratoryRate: sliders.respiratoryRate,
        bloodGlucose: sliders.bloodGlucose,
      });
      setLastSent(new Date());
      pushLog(`Sent vitals for ${selectedPatient?.patientName || selectedId}: HR ${sliders.heartRate}, BP ${sliders.systolic}/${sliders.diastolic}`);
      refresh();
    } catch (err) {
      console.error('[simulator] Send Vitals failed', err.response?.status, err.response?.data, err);
      const msg = err.response?.data?.message || err.message || 'Request failed';
      setError(`Send Vitals failed: ${msg}`);
      pushLog(`Send Vitals failed for ${selectedPatient?.patientName || selectedId}: ${msg}`, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleFetchPreset = async (level) => {
    if (!selectedId) return;
    const preset = PRESETS[level];
    setFetchingPreset(level);
    setError('');
    try {
      const reading = await preset.fn(selectedId);
      const [sys, dia] = (reading.bloodPressure || '120/80').split('/').map(Number);
      setSliders({
        heartRate: reading.heartRate, systolic: sys, diastolic: dia, temperature: reading.temperature,
        oxygenLevel: reading.oxygenLevel, respiratoryRate: reading.respiratoryRate, bloodGlucose: reading.bloodGlucose,
      });
      setLastSent(new Date());
      pushLog(`Fetched ${preset.logNote} reading for ${selectedPatient?.patientName || selectedId}`);
      refresh();
    } catch (err) {
      // Logging the exact status/body here is the key diagnostic: if this is
      // a 401, the axios interceptor (see api/client.js) will also have
      // logged "[auth] 401 from ..." and cleared the session, which is what
      // was showing up as an unexplained reload.
      console.error(`[simulator] ${preset.label} failed`, err.response?.status, err.response?.data, err);
      const msg = err.response?.data?.message || err.message || 'Request failed';
      setError(`${preset.label} failed: ${msg}`);
      pushLog(`${preset.label} failed for ${selectedPatient?.patientName || selectedId}: ${msg}`, 'error');
    } finally {
      setFetchingPreset(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Generate Vitals</h2>
          <div className="page-sub">Dial in a reading and send it, or fetch a healthy baseline instantly</div>
        </div>
        <select value={selectedId} onChange={e => setSelectedId(e.target.value)} className="select-full" style={{ width: 260 }}>
          {patients.map(p => <option key={p.patientId} value={p.patientId}>{p.patientName} ({p.patientId})</option>)}
        </select>
      </div>

      <div className="card panel" style={{ maxWidth: 520 }}>
        {error && <div className="error-banner">⚠ {error}</div>}
        <SliderRow label="Heart Rate (BPM)" value={sliders.heartRate} min={40} max={180}
          onChange={v => setSliders({ ...sliders, heartRate: v })} />
        <SliderRow label="Blood Pressure — Systolic" value={sliders.systolic} min={80} max={200}
          onChange={v => setSliders({ ...sliders, systolic: v })} />
        <SliderRow label="Blood Pressure — Diastolic" value={sliders.diastolic} min={50} max={130}
          onChange={v => setSliders({ ...sliders, diastolic: v })} />
        <SliderRow label="Temperature (°F)" value={sliders.temperature} min={95} max={106} step={0.1}
          onChange={v => setSliders({ ...sliders, temperature: v })} />
        <SliderRow label="SpO2 (%)" value={sliders.oxygenLevel} min={70} max={100}
          onChange={v => setSliders({ ...sliders, oxygenLevel: v })} />
        <SliderRow label="Respiratory Rate (/min)" value={sliders.respiratoryRate} min={8} max={40}
          onChange={v => setSliders({ ...sliders, respiratoryRate: v })} />
        <SliderRow label="Glucose Level (mg/dL)" value={sliders.bloodGlucose} min={50} max={300}
          onChange={v => setSliders({ ...sliders, bloodGlucose: v })} />

        <button className="btn" style={{ background: 'var(--sim)', color: '#fff', width: '100%', marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          onClick={handleSendVitals} disabled={!selectedId || sending}>
          <Send size={14} /> {sending ? 'Sending…' : (mqttStatus?.connected ? 'Publish via MQTT' : 'Send Vitals')}
        </button>

        <div className="preset-row">
          {Object.entries(PRESETS).map(([level, preset]) => {
            const Icon = preset.icon;
            return (
              <button key={level} className="btn btn-preset" style={{ borderColor: preset.color, color: preset.color }}
                onClick={() => handleFetchPreset(level)} disabled={!selectedId || fetchingPreset !== null}>
                <Icon size={13} /> {fetchingPreset === level ? 'Fetching…' : preset.label.replace('Fetch ', '')}
              </button>
            );
          })}
        </div>
        {lastSent && (
          <div className="last-sent">
            Last {mqttStatus?.connected ? 'published' : 'sent'}: {lastSent.toLocaleTimeString()}
          </div>
        )}
      </div>

      <style>{`
        .panel { padding: 18px; }
        .error-banner {
          padding: 10px 14px; margin-bottom: 14px; border-radius: 8px;
          background: var(--critical-bg); color: var(--critical); font-size: 12.5px; font-weight: 600;
        }
        .select-full { padding: 8px 10px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
        .last-sent { font-size: 11px; color: var(--text-dim); margin-top: 8px; text-align: center; }
        .preset-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
        .btn-preset {
          background: transparent; border: 1.5px solid; border-radius: 8px;
          padding: 9px 6px; font-size: 11.5px; font-weight: 600;
          display: flex; align-items: center; justify-content: center; gap: 5px;
        }
        .btn-preset:hover:not(:disabled) { filter: brightness(0.95); background: rgba(0,0,0,0.04); }
        .btn-preset:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>
    </div>
  );
}
