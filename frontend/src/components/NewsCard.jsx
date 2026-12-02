import React from 'react';
import { isFinanceRelevant, sanitizeExternalUrl, timeAgo } from '../utils/formatters';

export default function NewsCard({ item }) {
  if (!item || !item.headline) return null;

  // Filter out any headline containing non-ASCII characters
  if (/[^\x00-\x7F]/.test(item.headline)) {
    return null;
  }

  // Filter out any headline without finance-relevant keywords
  if (!isFinanceRelevant(item.headline)) {
    return null;
  }


  const {
    headline,
    source,
    published_at,
    url,
    sentiment = 'neutral',
    positive = 0,
    negative = 0,
    neutral = 0,
    credibility_score = 0.55,
    xai_keywords = [],
    keywords = [],
  } = item;

  const activeKeywords = (xai_keywords && xai_keywords.length > 0) ? xai_keywords : keywords;
  const sentimentLower = sentiment.toLowerCase();

  // Sentiment badge: text only, no fill background, 10px, 600 weight, 0.08em letter-spacing, 2px 6px padding, 3px radius
  const badgeConfig = {
    positive: {
      label: 'BULLISH',
      score: Math.round(positive * 100),
      color: 'var(--bull)',
      borderColor: 'var(--bull-dim)',
    },
    negative: {
      label: 'BEARISH',
      score: Math.round(negative * 100),
      color: 'var(--bear)',
      borderColor: 'var(--bear-dim)',
    },
    neutral: {
      label: 'NEUTRAL',
      score: Math.round(neutral * 100),
      color: 'var(--neutral)',
      borderColor: 'var(--border-subtle)',
    },
  }[sentimentLower] || {
    label: 'NEUTRAL',
    score: Math.round(neutral * 100),
    color: 'var(--neutral)',
    borderColor: 'var(--border-subtle)',
  };

  const credPct = Math.round(credibility_score * 100);
  const safeUrl = sanitizeExternalUrl(url);

  return (
    <div
      className="news-card"
      style={{
        padding: '16px 18px',
        borderRadius: '6px',
        background: '#0a0a0a',
        border: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      {/* Top Row: Source name (var(--text-muted), 12px, Space Grotesk) & Timestamp (var(--text-muted), 11px, JetBrains Mono) */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
            {source || 'Financial News'}
          </span>
          {published_at && (
            <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              • {timeAgo(published_at)}
            </span>
          )}
        </div>

        {/* Sentiment Badge: text only, 10px, 600 weight, 0.08em letter-spacing, padding 2px 6px, border-radius 3px */}
        <div
          style={{
            padding: '2px 6px',
            borderRadius: '3px',
            fontSize: '10px',
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            background: 'transparent',
            color: badgeConfig.color,
            border: `1px solid ${badgeConfig.borderColor}`,
          }}
        >
          <span>{badgeConfig.label}</span>
          <span className="mono">{badgeConfig.score}%</span>
        </div>
      </div>

      {/* Middle Row: Headline (var(--text-primary), 13px, line-height 1.5, font-weight 500) */}
      <a
        href={safeUrl}
        target={safeUrl !== '#' ? '_blank' : '_self'}
        rel="noopener noreferrer"
        style={{
          color: 'var(--text-primary)',
          textDecoration: 'none',
          fontSize: '13px',
          fontWeight: 500,
          lineHeight: 1.5,
          display: 'block',
          transition: 'color 120ms ease',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-hover)')}
        onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
      >
        {headline}
      </a>

      {/* Bottom Row: XAI Driver Keywords & Credibility Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          paddingTop: '8px',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        {/* XAI Driver Keywords */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span className="section-label" style={{ fontSize: '10px' }}>
            XAI DRIVERS:
          </span>
          {activeKeywords && activeKeywords.length > 0 ? (
            activeKeywords.map((kw, i) => (
              <span
                key={i}
                className="mono"
                style={{
                  background: 'var(--accent-dim)',
                  border: '1px solid rgba(99, 102, 241, 0.15)',
                  color: 'var(--accent-hover)',
                  fontSize: '11px',
                  padding: '2px 7px',
                  borderRadius: '3px',
                }}
              >
                {kw}
              </span>
            ))
          ) : (
            <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>none</span>
          )}
        </div>

        {/* Credibility Bar: 3px height, fill: var(--accent), track: rgba(255,255,255,0.04) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '140px' }}>
          <div style={{ flex: 1, height: '3px', background: 'rgba(255, 255, 255, 0.04)', borderRadius: '1.5px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${credPct}%`,
                height: '100%',
                background: 'var(--accent)',
                borderRadius: '1.5px',
              }}
            />
          </div>
          <span
            className="mono"
            style={{
              fontSize: '10px',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
              whiteSpace: 'nowrap',
            }}
          >
            Credibility: {credPct}%
          </span>
        </div>
      </div>
    </div>
  );
}
