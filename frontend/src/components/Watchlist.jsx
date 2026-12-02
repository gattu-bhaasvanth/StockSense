import React, { useState } from 'react';

function truncate(str, max = 20) {
  if (!str) return '';
  return str.length > max ? `${str.slice(0, max)}…` : str;
}

function getSentimentColor(sentiment) {
  const s = (sentiment || '').toLowerCase();
  if (s.includes('pos') || s.includes('bull')) return '#22c55e';
  if (s.includes('neg') || s.includes('bear')) return '#ef4444';
  return 'rgba(255, 255, 255, 0.4)';
}

export default function Watchlist({ watchlist = [], onRemove, onAnalyze }) {

  const [isOpen, setIsOpen] = useState(false);
  const [isHeaderHovered, setIsHeaderHovered] = useState(false);

  // Empty state handling
  if (!watchlist || watchlist.length === 0) {
    return (
      <div style={{ maxWidth: '640px', width: '100%', margin: '0 auto' }}>
        <div
          style={{
            backgroundColor: '#0a0a0a',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '6px',
            padding: '12px 16px',
            fontSize: '12px',
            color: 'rgba(255, 255, 255, 0.4)',
            fontFamily: 'var(--font-sans)',
            textAlign: 'center',
          }}
        >
          No stocks saved. Analyze a stock and save it to your watchlist.
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '640px', width: '100%', margin: '0 auto' }}>
      {/* Watchlist toggle header: collapsed by default, displays count and toggle arrow */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          background: 'none',
          border: 'none',
          fontSize: '12px',
          color: isHeaderHovered ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.5)',
          cursor: 'pointer',
          padding: '10px 0',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          fontFamily: 'var(--font-sans)',
          transition: 'color 120ms ease',
        }}
        onMouseEnter={() => setIsHeaderHovered(true)}
        onMouseLeave={() => setIsHeaderHovered(false)}
      >
        <span>Watchlist ({watchlist.length})</span>
        <span style={{ fontSize: '10px' }}>{isOpen ? '▲' : '▼'}</span>
      </button>

      {/* Collapsible Panel */}
      {isOpen && (
        <div
          className="watchlist-panel"
          style={{
            backgroundColor: '#0a0a0a',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '6px',
            overflow: 'hidden',
            marginTop: '4px',
          }}
        >
          {/* Max 10 message if full */}
          {watchlist.length >= 10 && (
            <div
              style={{
                padding: '8px 16px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                fontSize: '11px',
                fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                color: 'rgba(245, 158, 11, 0.9)',
                backgroundColor: 'rgba(245, 158, 11, 0.05)',
              }}
            >
              Watchlist full (max 10 stocks). Remove a stock to save new ones.
            </div>
          )}

          {watchlist.map((stock, idx) => {
            const isPos = stock.price_change_pct != null
              ? stock.price_change_pct >= 0
              : (stock.change != null ? stock.change >= 0 : true);
            const priceColor = isPos ? '#22c55e' : '#ef4444';
            const sentimentColor = getSentimentColor(stock.sentiment);
            const rawPrice = stock.current_price ?? stock.price;
            const formattedPrice = rawPrice != null
              ? `₹${Number(rawPrice).toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              : '—';
            const companyName = stock.company_name || stock.companyName || stock.ticker;

            return (
              <div
                key={stock.ticker}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderBottom:
                    idx === watchlist.length - 1
                      ? 'none'
                      : '1px solid rgba(255, 255, 255, 0.04)',
                  transition: 'background-color 120ms ease',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.02)')
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.backgroundColor = 'transparent')
                }
              >
                {/* Ticker & Company */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    minWidth: '160px',
                  }}
                >
                  <span
                    className="mono"
                    style={{
                      fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                      color: '#ffffff',
                      fontSize: '13px',
                      fontWeight: 600,
                    }}
                  >
                    {stock.ticker}
                  </span>
                  <span
                    style={{
                      color: 'rgba(255, 255, 255, 0.5)',
                      fontSize: '12px',
                    }}
                    title={companyName}
                  >
                    {truncate(companyName, 20)}
                  </span>
                </div>

                {/* Price, Sentiment, Emotion */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span
                      className="mono"
                      style={{
                        fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                        fontSize: '12px',
                        color: priceColor,
                        fontWeight: 600,
                      }}
                    >
                      {formattedPrice}
                    </span>
                    {(stock.price_change_pct != null || stock.change != null) && (
                      <span
                        className="mono"
                        style={{
                          fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                          fontSize: '11px',
                          color: priceColor,
                        }}
                      >
                        {(stock.price_change_pct ?? stock.change) >= 0 ? '+' : ''}
                        {stock.price_change_pct ?? stock.change}%
                      </span>
                    )}
                  </div>

                  <span
                    style={{
                      color: sentimentColor,
                      fontSize: '10px',
                      fontWeight: 600,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {stock.sentiment || 'NEUTRAL'}
                  </span>

                  <span
                    style={{
                      color: 'rgba(255, 255, 255, 0.4)',
                      fontSize: '11px',
                    }}
                  >
                    {stock.emotion || 'Stable'}
                  </span>
                </div>

                {/* Actions: Analyze + Remove */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <button
                    type="button"
                    onClick={() => onAnalyze && onAnalyze(stock.ticker)}
                    style={{
                      color: '#6366f1',
                      fontSize: '11px',
                      fontFamily: 'var(--font-sans)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '2px 4px',
                      transition: 'color 120ms ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#818cf8')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = '#6366f1')}
                  >
                    Analyze
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemove && onRemove(stock.ticker)}
                    title="Remove from watchlist"
                    style={{
                      color: 'rgba(255, 255, 255, 0.2)',
                      fontSize: '16px',
                      lineHeight: 1,
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '2px 4px',
                      transition: 'color 120ms ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.color = 'rgba(255, 255, 255, 0.2)')
                    }
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
