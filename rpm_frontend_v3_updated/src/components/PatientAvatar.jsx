const PALETTE = ['#2952CC', '#1E8E5A', '#C77E14', '#7C4DDB', '#D93448', '#0E8388', '#B8562C'];

function hashColor(str) {
  let hash = 0;
  for (let i = 0; i < (str || '').length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

function initials(name) {
  if (!name) return '?';
  return name.trim().split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase();
}

export default function PatientAvatar({ name, size = 40 }) {
  return (
    <div
      className="patient-avatar"
      style={{
        width: size, height: size, borderRadius: '50%',
        background: hashColor(name), color: '#fff',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size * 0.38, fontWeight: 700, flexShrink: 0,
      }}
    >
      {initials(name)}
    </div>
  );
}
