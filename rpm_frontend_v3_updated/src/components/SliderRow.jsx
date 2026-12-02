export default function SliderRow({ label, value, min, max, step = 1, onChange }) {
  return (
    <div className="slider-row">
      <div className="slider-top">
        <span>{label}</span>
        <span className="mono">{value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))} />

      <style>{`
        .slider-row { margin-bottom: 12px; }
        .slider-top { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-muted); margin-bottom: 4px; }
        input[type="range"] { width: 100%; accent-color: var(--sim); }
      `}</style>
    </div>
  );
}
