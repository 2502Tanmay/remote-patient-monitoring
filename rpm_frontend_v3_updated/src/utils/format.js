export function riskPillClass(risk) {
  switch ((risk || '').toLowerCase()) {
    case 'critical': return 'pill pill-critical';
    case 'warning': return 'pill pill-warning';
    case 'normal': return 'pill pill-normal';
    default: return 'pill pill-muted';
  }
}

export function severityPillClass(sev) {
  switch ((sev || '').toLowerCase()) {
    case 'critical': return 'pill pill-critical';
    case 'warning': return 'pill pill-warning';
    case 'info': return 'pill pill-info';
    default: return 'pill pill-muted';
  }
}

export function formatTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(iso) {
  if (!iso) return '—';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export function alertTypeLabel(type) {
  const map = {
    HIGH_HEART_RATE: 'High Heart Rate',
    LOW_OXYGEN: 'Low Oxygen',
    HIGH_BLOOD_PRESSURE: 'High Blood Pressure',
    FEVER: 'Fever',
    ABNORMAL_GLUCOSE: 'Abnormal Glucose',
    DEVICE_OFFLINE: 'Device Offline',
    DEVICE_RECONNECTED: 'Device Reconnected',
  };
  return map[type] || type;
}
