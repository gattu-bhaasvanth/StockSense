import React, { useId } from 'react';

const STANCE_META = {
  panic: {
    position: 8,
    color: 'var(--bear)',
    summary: 'Heavy bearish pressure & heightened anxiety.',
  },
  fear: {
    position: 25,
    color: '#f97316',
    summary: 'Cautious positioning amid adverse headlines.',
  },
  stable: {
    position: 50,
    color: 'var(--text-secondary)',
    summary: 'Balanced headlines & range-bound sentiment.',
  },
  optimistic: {
    position: 72,
    color: 'var(--bull)',
    summary: 'Positive news flow & resilient confidence.',
  },
  euphoria: {
    position: 92,
    color: '#f59e0b',
    summary: 'Strong bullish momentum & breakout catalysts.',
  },
};

function getStanceMeta(label) {
  const l = (label || 'stable').toLowerCase();
  if (l.includes('euphoria')) return STANCE_META.euphoria;
  if (l.includes('optimistic') || l.includes('bullish')) return STANCE_META.optimistic;
  if (l.includes('fear')) return STANCE_META.fear;
  if (l.includes('panic') || l.includes('bearish')) return STANCE_META.panic;
  return STANCE_META.stable;
}

export default function EmotionIndex({ emotionData }) {
  const gradientId = `emotionArc-${useId().replace(/:/g, '')}`;
  const emotion = emotionData || {
    label: 'Stable',
    score: 50,
  };

  const stanceMeta = getStanceMeta(emotion.label);
  const activeColor = stanceMeta.color;
  const dotPosition = stanceMeta.position;

  // Semi-circular arc coordinates (center 100, 92; radius 74; left 26 -> right 174)
  const cx = 100;
  const cy = 92;
  const radius = 74;
  const theta = Math.PI * (1 - dotPosition / 100);
  const arcDotX = cx + radius * Math.cos(theta);
  const arcDotY = cy - radius * Math.sin(theta);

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
      <div style={{ marginBottom: '8px' }}>
        <span className="section-label">
          Market Emotion
        </span>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px' }}>
          Emotion Index
        </h2>
      </div>

      {/* Minimal Semi-Circular Arc Gauge + Main Emotion Display */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '8px 0 16px',
          textAlign: 'center',
          flex: 1,
        }}
      >
        <svg
          viewBox="0 0 200 106"
          aria-hidden="true"
          style={{
            width: '188px',
            height: '100px',
            overflow: 'visible',
            marginBottom: '2px',
          }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="25%" stopColor="#f97316" />
              <stop offset="50%" stopColor="#94a3b8" />
              <stop offset="75%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>

          {/* Subtle track */}
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke="rgba(255, 255, 255, 0.07)"
            strokeWidth="8"
            strokeLinecap="round"
          />

          {/* Gradient arc */}
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="5"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />

          {/* Marker dot */}
          <circle
            cx={arcDotX}
            cy={arcDotY}
            r="7"
            fill="rgba(255, 255, 255, 0.16)"
            style={{ transition: 'cx 400ms ease, cy 400ms ease' }}
          />
          <circle
            cx={arcDotX}
            cy={arcDotY}
            r="4.5"
            fill="#ffffff"
            stroke="#0d0f14"
            strokeWidth="1.5"
            style={{ transition: 'cx 400ms ease, cy 400ms ease' }}
          />
        </svg>

        <div
          style={{
            fontSize: '1.85rem',
            fontWeight: 700,
            color: activeColor,
            letterSpacing: '-0.02em',
            textTransform: 'uppercase',
            lineHeight: 1.1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div>
            {emotion.label}
          </div>
        </div>
        <div
          style={{
            fontSize: '12px',
            color: 'var(--text-muted)',
            marginTop: '4px',
          }}
        >
          Market Stance
        </div>
        <p
          style={{
            fontSize: '12px',
            color: 'rgba(255, 255, 255, 0.56)',
            marginTop: '8px',
            lineHeight: 1.4,
            maxWidth: '240px',
          }}
          title={emotion.description || stanceMeta.summary}
        >
          {stanceMeta.summary}
        </p>
      </div>

      {/* Visual Gauge Bar: 6px height, linear-gradient, 10px white circle indicator */}
      <div style={{ marginTop: 'auto', marginBottom: '8px' }}>
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '6px',
            borderRadius: '3px',
            background: 'linear-gradient(to right, #ef4444, #f97316, #94a3b8, #22c55e, #f59e0b)',
          }}
        >
          {/* Indicator dot: 10px circle, white, positioned by dotPosition, transition 400ms ease */}
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: `${dotPosition}%`,
              transform: 'translate(-50%, -50%)',
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: '#ffffff',
              boxShadow: '0 0 2px rgba(0, 0, 0, 0.6)',
              transition: 'left 400ms ease',
              pointerEvents: 'none',
            }}
          />
        </div>

        {/* Labels under the gauge: 10px, var(--text-muted), JetBrains Mono, uppercase */}
        <div
          className="mono"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '10px',
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            marginTop: '10px',
            padding: '0 2px',
          }}
        >
          <span style={{ color: dotPosition === 8 ? 'var(--bear)' : 'inherit', fontWeight: dotPosition === 8 ? 600 : 400 }}>Panic</span>
          <span style={{ color: dotPosition === 25 ? '#f97316' : 'inherit', fontWeight: dotPosition === 25 ? 600 : 400 }}>Fear</span>
          <span style={{ color: dotPosition === 50 ? 'var(--text-secondary)' : 'inherit', fontWeight: dotPosition === 50 ? 600 : 400 }}>Stable</span>
          <span style={{ color: dotPosition === 72 ? 'var(--bull)' : 'inherit', fontWeight: dotPosition === 72 ? 600 : 400 }}>Optimistic</span>
          <span style={{ color: dotPosition === 92 ? '#f59e0b' : 'inherit', fontWeight: dotPosition === 92 ? 600 : 400 }}>Euphoria</span>
        </div>
      </div>
    </div>
  );
}
