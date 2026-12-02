import React, { useState } from 'react';

export default function StockHeader({ data, watchlist = [], setWatchlist }) {
  if (!data) return null;

  const [fullWarning, setFullWarning] = useState(false);

  const {
    ticker,
    company_name,
    current_price,
    price_change_pct,
    sentiment,
    dominant_sentiment,
    contradictory_signals,
    top_keywords,
  } = data;

  const currentSentiment = (dominant_sentiment || sentiment || 'neutral').toUpperCase();
  const isPositiveChange = price_change_pct !== null && price_change_pct >= 0;
  const isNeutralChange = price_change_pct === 0 || price_change_pct === null;

  const formattedPrice = current_price !== undefined && current_price !== null
    ? `₹${Number(current_price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : '₹ --';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Contradictory Signal Alert: 3px solid #f59e0b left border, plain '!' box, no emoji */}
      {contradictory_signals && contradictory_signals.has_contradiction && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '6px',
            background: 'rgba(245, 158, 11, 0.06)',
            border: '1px solid rgba(245, 158, 11, 0.2)',
            borderLeft: '3px solid #f59e0b',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            className="mono"
            style={{
              width: '18px',
              height: '18px',
              borderRadius: '3px',
              background: 'rgba(245, 158, 11, 0.15)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              color: '#f59e0b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '11px',
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            !
          </div>
          <div style={{ flex: 1, fontSize: '13px', color: 'rgba(245, 158, 11, 0.9)' }}>
            <span style={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Signal Divergence: {contradictory_signals.type}
            </span>
            <span style={{ margin: '0 8px', opacity: 0.6 }}>—</span>
            <span>{contradictory_signals.description}</span>
          </div>
        </div>
      )}

      {/* Main Stock Header Card - blends into page background with no border/glow */}
      <div
        style={{
          padding: '24px 0',
          borderRadius: '6px',
          background: 'transparent',
          border: 'none',
          boxShadow: 'none',
          outline: 'none',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '24px',
        }}
      >
        {/* Left: Company & Ticker */}
        <div style={{ flex: 1, minWidth: '280px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            {/* Ticker + exchange: plain text, var(--text-muted), JetBrains Mono, 12px, no colored background */}
            <span
              className="mono"
              style={{
                fontSize: '12px',
                color: 'var(--text-muted)',
              }}
            >
              {ticker.endsWith('.BO') ? 'BSE' : 'NSE'} · {ticker}
            </span>
            <span
              className="mono"
              style={{
                fontSize: '11px',
                color: 'var(--text-muted)',
              }}
            >
              • 15-min delay
            </span>
          </div>

          {/* Company name: 2rem, font-weight 600, letter-spacing -0.03em */}
          <h1
            style={{
              fontSize: '2rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
              letterSpacing: '-0.03em',
              margin: '0 0 10px 0',
              lineHeight: 1.2,
            }}
          >
            {company_name}
          </h1>

          {/* Top XAI Keywords */}
          {top_keywords && top_keywords.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span className="section-label" style={{ marginRight: '2px' }}>
                Top Drivers:
              </span>
              {top_keywords.map((kw, i) => (
                <span
                  key={i}
                  className="mono"
                  style={{
                    fontSize: '11px',
                    padding: '2px 8px',
                    borderRadius: '3px',
                    background: 'var(--accent-dim)',
                    border: '1px solid rgba(99, 102, 241, 0.2)',
                    color: 'var(--accent-hover)',
                  }}
                >
                  {kw}
                </span>
              ))}
            </div>
          )}

          {/* Save to Watchlist Button: below XAI drivers row, left aligned */}
          <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                if (!setWatchlist) return;
                const isSaved = watchlist.some((item) => item.ticker === ticker);
                if (isSaved) {
                  setWatchlist((prev) => prev.filter((item) => item.ticker !== ticker));
                } else {
                  if (watchlist.length >= 10) {
                    setFullWarning(true);
                    setTimeout(() => setFullWarning(false), 3000);
                    return;
                  }
                  const newStock = {
                    ticker,
                    company_name: company_name || ticker,
                    companyName: company_name || ticker,
                    current_price,
                    price: current_price,
                    price_change_pct,
                    change: price_change_pct,
                    sentiment: dominant_sentiment || sentiment || 'neutral',
                    emotion: data.emotion_index?.label || 'Stable',
                    timestamp: new Date().toISOString(),
                  };
                  setWatchlist((prev) => [newStock, ...prev.filter((i) => i.ticker !== ticker)]);
                }
              }}
              style={{
                background: 'transparent',
                border: watchlist.some((item) => item.ticker === ticker)
                  ? '1px solid rgba(99,102,241,0.4)'
                  : '1px solid rgba(255,255,255,0.15)',
                color: watchlist.some((item) => item.ticker === ticker)
                  ? 'rgba(99,102,241,0.8)'
                  : 'rgba(255,255,255,0.6)',
                fontSize: '12px',
                borderRadius: '4px',
                padding: '5px 12px',
                cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
                transition: 'border-color 120ms ease, color 120ms ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
              onMouseEnter={(e) => {
                if (!watchlist.some((item) => item.ticker === ticker)) {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
                }
              }}
              onMouseLeave={(e) => {
                if (!watchlist.some((item) => item.ticker === ticker)) {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)';
                }
              }}
            >
              {watchlist.some((item) => item.ticker === ticker) ? 'Saved ✓' : 'Save to Watchlist'}
            </button>
            {fullWarning && (
              <span
                className="mono"
                style={{
                  fontSize: '11px',
                  color: 'var(--bear)',
                }}
              >
                Watchlist full (max 10 stocks)
              </span>
            )}
          </div>
        </div>

        {/* Right: Price, Change & Clean FinBERT Text */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
          {/* Stock Price: 3rem, font-weight 700, letter-spacing -0.04em, JetBrains Mono, #ffffff */}
          <div
            className="mono"
            style={{
              fontSize: '3rem',
              fontWeight: 700,
              color: '#ffffff',
              letterSpacing: '-0.04em',
              lineHeight: 1,
            }}
          >
            {formattedPrice}
          </div>
          
          {/* Daily Price Change Pill: translucent emerald/red pill badge */}
          <div
            className="mono"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              marginTop: '6px',
              padding: '4px 10px',
              borderRadius: '9999px',
              fontSize: '13px',
              fontWeight: 600,
              background: isNeutralChange
                ? 'rgba(255, 255, 255, 0.05)'
                : isPositiveChange
                ? 'rgba(16, 185, 129, 0.10)'
                : 'rgba(239, 68, 68, 0.10)',
              border: isNeutralChange
                ? '1px solid rgba(255, 255, 255, 0.10)'
                : isPositiveChange
                ? '1px solid rgba(16, 185, 129, 0.20)'
                : '1px solid rgba(239, 68, 68, 0.20)',
              color: isNeutralChange
                ? 'var(--neutral)'
                : isPositiveChange
                ? '#34d399'
                : '#f87171',
            }}
          >
            <span>{isNeutralChange ? '•' : isPositiveChange ? '▲ +' : '▼ '}</span>
            <span>{price_change_pct !== null ? `${Math.abs(price_change_pct)}%` : '--'}</span>
            <span style={{ fontSize: '11px', opacity: 0.72, marginLeft: '2px' }}>(1D)</span>
          </div>

          {/* FinBERT sentiment: remove box entirely, show as "FinBERT: NEUTRAL" in 12px var(--text-muted) */}
          <div
            className="mono"
            style={{
              fontSize: '12px',
              color: 'var(--text-muted)',
              marginTop: '4px',
              letterSpacing: '0.04em',
            }}
          >
            FinBERT: <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{currentSentiment}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
