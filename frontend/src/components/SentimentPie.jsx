import React, { useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Sector } from 'recharts';

function normalizePercentages(posRaw, neuRaw, negRaw) {
  const raws = [
    Math.max(0, Number(posRaw) || 0),
    Math.max(0, Number(neuRaw) || 0),
    Math.max(0, Number(negRaw) || 0),
  ];
  const sum = raws[0] + raws[1] + raws[2];
  if (sum <= 0) return [33.4, 33.3, 33.3];

  // Scale to 1000 tenths so rounded 1-decimal values always sum to 100.0%
  const exactTenths = raws.map((v) => (v / sum) * 1000);
  const floored = exactTenths.map((v) => Math.floor(v));
  const remainder = 1000 - floored.reduce((a, b) => a + b, 0);

  const order = exactTenths
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i++) {
    floored[order[i % 3].idx] += 1;
  }

  return floored.map((t) => Number((t / 10).toFixed(1)));
}

function renderActiveSlice(props) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <g style={{ filter: `drop-shadow(0 0 8px ${fill}66)` }}>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 1}
        outerRadius={outerRadius + 4}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
    </g>
  );
}

export default function SentimentPie({ distribution, dominantSentiment }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const [positive, neutral, negative] = normalizePercentages(
    distribution?.positive ?? 50,
    distribution?.neutral ?? 30,
    distribution?.negative ?? 20
  );

  // Donut chart colors: Positive: var(--bull) (#22c55e), Neutral: var(--accent) (#6366f1), Negative: var(--bear) (#ef4444)
  const data = [
    { name: 'Positive', key: 'positive', value: positive, color: '#22c55e', label: 'Bullish' },
    { name: 'Neutral', key: 'neutral', value: neutral, color: '#6366f1', label: 'Neutral' },
    { name: 'Negative', key: 'negative', value: negative, color: '#ef4444', label: 'Bearish' },
  ];

  const normalizedMap = { positive, neutral, negative };
  const dominant = (dominantSentiment || 'positive').toLowerCase();
  const dominantColor = dominant === 'positive' ? '#22c55e' : dominant === 'negative' ? '#ef4444' : '#6366f1';
  const activeItem = hoveredIndex !== null ? data[hoveredIndex] : null;
  const centerValue = activeItem
    ? activeItem.value.toFixed(1)
    : (normalizedMap[dominant] !== undefined ? normalizedMap[dominant] : positive).toFixed(1);
  const centerLabel = activeItem ? activeItem.name : dominant;
  const centerColor = activeItem ? activeItem.color : dominantColor;

  return (
    <div
      className="glass-panel analytics-card"
      style={{
        padding: '24px',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
        <div>
          <span className="section-label">
            Sentiment Weighting
          </span>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px' }}>
            FinBERT Distribution
          </h2>
        </div>
        <span
          className="mono"
          style={{
            fontSize: '11px',
            color: 'var(--text-muted)',
          }}
        >
          Weighted
        </span>
      </div>

      {/* Donut Chart with Center Display */}
      <div style={{ position: 'relative', width: '100%', height: 180, marginTop: '4px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              innerRadius={54}
              outerRadius={76}
              paddingAngle={3}
              dataKey="value"
              stroke="none"
              isAnimationActive={false}
              activeIndex={hoveredIndex !== null ? hoveredIndex : undefined}
              activeShape={renderActiveSlice}
              onMouseEnter={(_, index) => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  fillOpacity={hoveredIndex === null || hoveredIndex === index ? 1 : 0.35}
                  style={{ cursor: 'pointer', transition: 'fill-opacity 160ms ease' }}
                />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload;
                  return (
                    <div
                      style={{
                        background: 'rgba(13, 15, 20, 0.96)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        padding: '6px 10px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontFamily: 'var(--font-mono)',
                        color: '#ffffff',
                        boxShadow: '0 6px 18px rgba(0, 0, 0, 0.55)',
                      }}
                    >
                      {item.name}: {item.value.toFixed(1)}%
                    </div>
                  );
                }
                return null;
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        {/* Center Donut Label: percentage in JetBrains Mono 1.4rem */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            className="mono"
            style={{
              fontSize: '1.4rem',
              fontWeight: 700,
              color: centerColor,
              lineHeight: 1,
              transition: 'color 150ms ease',
            }}
          >
            {centerValue}%
          </div>
          <div
            style={{
              fontSize: '10px',
              fontWeight: 600,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginTop: '4px',
            }}
          >
            {centerLabel}
          </div>
        </div>
      </div>

      {/* Legend Labels: var(--text-secondary), 12px */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: 'auto', paddingTop: '10px' }}>
        {data.map((item, idx) => {
          const isHovered = hoveredIndex === idx;
          return (
            <div
              key={item.name}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              style={{
                padding: '6px 8px',
                borderRadius: '4px',
                background: isHovered ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.03)',
                border: isHovered ? `1px solid ${item.color}66` : '1px solid rgba(255, 255, 255, 0.06)',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'border-color 150ms ease, background 150ms ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', marginBottom: '2px' }}>
                <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: item.color }}></span>
                <span style={{ fontSize: '12px', color: isHovered ? '#ffffff' : 'var(--text-secondary)' }}>{item.name}</span>
              </div>
              <div className="mono" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                {item.value.toFixed(1)}%
              </div>
            </div>
          );
        })}
      </div>

      {/* "Weighted by source credibility": var(--text-muted), 11px, bottom of card */}
      <div
        className="mono"
        style={{
          textAlign: 'center',
          marginTop: '12px',
          fontSize: '11px',
          color: 'var(--text-muted)',
        }}
      >
        Weighted by source credibility
      </div>
    </div>
  );
}
