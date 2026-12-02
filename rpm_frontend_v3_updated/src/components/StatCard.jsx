export default function StatCard({ label, value, unit, accent }) {
  return (
    <div className="card stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value mono" style={{ color: accent || 'var(--text)' }}>
        {value}
        {unit && <span className="stat-unit">{unit}</span>}
      </div>

      <style>{`
        .stat-card {
          padding: 16px 18px;
        }
        .stat-label {
          font-size: 11px;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.03em;
          margin-bottom: 8px;
        }
        .stat-value {
          font-size: 24px;
          font-weight: 600;
        }
        .stat-unit {
          font-size: 12px;
          color: var(--text-dim);
          margin-left: 4px;
          font-weight: 500;
        }
      `}</style>
    </div>
  );
}
