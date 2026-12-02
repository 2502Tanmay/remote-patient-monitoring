import { memo, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatTime } from '../utils/format';

/**
 * Memoised so the (relatively heavy) recharts SVG tree is not rebuilt every
 * time the surrounding dashboard re-renders - only when this chart's own data
 * or labels actually change.
 */
function VitalTrendChart({ data, dataKey, color = '#2952CC', label, unit }) {
  const chartData = useMemo(
    () => [...data].reverse().map(v => ({
      time: v.recordedAt,
      value: v[dataKey],
    })),
    [data, dataKey],
  );

  return (
    <div className="vital-trend">
      <div className="vt-label">{label} {unit && <span className="vt-unit">({unit})</span>}</div>
      <ResponsiveContainer width="100%" height={110}>
        <LineChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid stroke="#EEF1F7" vertical={false} />
          <XAxis
            dataKey="time"
            tickFormatter={formatTime}
            tick={{ fontSize: 10, fill: '#9AA3B8' }}
            axisLine={false}
            tickLine={false}
            minTickGap={30}
          />
          <YAxis tick={{ fontSize: 10, fill: '#9AA3B8' }} axisLine={false} tickLine={false} width={32} />
          <Tooltip
            labelFormatter={formatTime}
            contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid #E4E8F1' }}
          />
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>

      <style>{`
        .vital-trend { width: 100%; }
        .vt-label { font-size: 12px; font-weight: 600; color: var(--text); margin-bottom: 2px; }
        .vt-unit { font-weight: 400; color: var(--text-dim); }
      `}</style>
    </div>
  );
}

export default memo(VitalTrendChart);
