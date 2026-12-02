import React from 'react';

const SECTOR_ABBR = {
  banking: 'BANK',
  it: 'IT',
  energy: 'NRG',
  auto: 'AUTO',
  pharma: 'RX',
  fmcg: 'FMCG',
};

export default function SectorHeatmap({ sectors = [], onSelectStock, currentTicker }) {
  if (!sectors || sectors.length === 0) {
    return null;
  }

  const getSentimentBorderColor = (sentiment = '') => {
    const s = sentiment.toLowerCase();
    if (s.includes('bullish') || s.includes('positive') || s.includes('optimistic') || s.includes('euphoria')) {
      return 'var(--bull)';
    }
    if (s.includes('bearish') || s.includes('negative') || s.includes('panic') || s.includes('fear')) {
      return 'var(--bear)';
    }
    return 'var(--border-strong)';
  };

  const getBadgeStyle = (sentiment = '') => {
    const s = sentiment.toUpperCase();
    if (s.includes('BULLISH') || s.includes('OPTIMISTIC') || s.includes('EUPHORIA') || s.includes('POSITIVE')) {
      return {
        color: 'var(--bull)',
        border: '1px solid var(--bull-dim)',
        background: 'transparent',
      };
    }
    if (s.includes('BEARISH') || s.includes('PANIC') || s.includes('FEAR') || s.includes('NEGATIVE')) {
      return {
        color: 'var(--bear)',
        border: '1px solid var(--bear-dim)',
        background: 'transparent',
      };
    }
    return {
      color: 'var(--neutral)',
      border: '1px solid var(--border-subtle)',
      background: 'transparent',
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <span className="section-label">
            NSE / BSE BROAD MARKET
          </span>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
            Indian Sector Sentiment
          </h2>
        </div>
        <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          Click constituent stock to analyze
        </div>
      </div>

      {/* Grid of 6 Sector Cards: 2x3 layout on desktop (lg:grid-cols-3) */}
      <div className="sector-grid">
        {sectors.map((sector) => {
          const isPositiveChange = sector.change_pct >= 0;
          const posPct = sector.positive_pct || 50;
          const negPct = sector.negative_pct || 20;
          const abbr = SECTOR_ABBR[sector.id] || sector.code || sector.icon || 'SEC';
          const leftBorderColor = getSentimentBorderColor(sector.sentiment);
          const badgeStyle = getBadgeStyle(sector.sentiment);

          return (
            <div
              key={sector.id}
              className="glass-panel"
              style={{
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                borderRadius: '6px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderLeft: `2px solid ${leftBorderColor}`,
              }}
            >
              {/* Header: Sector Abbreviation (JetBrains Mono 10px uppercase), Name (14px font-weight 600), Benchmark Change */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      className="mono"
                      style={{
                        fontSize: '10px',
                        fontWeight: 600,
                        color: 'var(--text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {abbr}
                    </span>
                    <span className="mono" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                      · {sector.index_name}
                    </span>
                  </div>
                  <h3
                    style={{
                      fontSize: '14px',
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      marginTop: '4px',
                      fontFamily: 'var(--font-sans)',
                    }}
                  >
                    {sector.name}
                  </h3>
                </div>

                <div
                  className="mono"
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    color: isPositiveChange ? 'var(--bull)' : 'var(--bear)',
                  }}
                >
                  {isPositiveChange ? '+' : ''}{sector.change_pct}%
                </div>
              </div>

              {/* Sentiment Badge (no duplicate emotion text): 10px, 600 weight, 0.08em letter spacing, 2px 6px padding, 3px radius */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 600,
                    letterSpacing: '0.08em',
                    padding: '2px 6px',
                    borderRadius: '3px',
                    background: 'transparent',
                    textTransform: 'uppercase',
                    display: 'inline-flex',
                    alignItems: 'center',
                    ...badgeStyle,
                  }}
                >
                  {sector.sentiment}
                </span>
              </div>

              {/* Bullish/Bearish bar: height 2px, background rgba(255,255,255,0.06), bullish: var(--bull), bearish: var(--bear) */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    height: '2px',
                    borderRadius: '1px',
                    overflow: 'hidden',
                    background: 'rgba(255, 255, 255, 0.06)',
                  }}
                >
                  <div style={{ width: `${posPct}%`, background: 'var(--bull)' }} />
                  <div style={{ width: `${100 - posPct - negPct}%`, background: 'var(--border-subtle)' }} />
                  <div style={{ width: `${negPct}%`, background: 'var(--bear)' }} />
                </div>
                <div
                  className="mono"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '10px',
                    color: 'var(--text-muted)',
                    marginTop: '5px',
                  }}
                >
                  <span style={{ color: 'var(--bull)' }}>{posPct}% Bull</span>
                  <span style={{ color: 'var(--bear)' }}>{negPct}% Bear</span>
                </div>
              </div>

              {/* Constituents: JetBrains Mono 11px, background var(--bg-elevated), border 1px solid var(--border-subtle), border-radius 3px, padding 3px 8px */}
              <div>
                <div
                  className="section-label"
                  style={{
                    fontSize: '10px',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    marginBottom: '8px',
                  }}
                >
                  CONSTITUENTS:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {sector.top_stocks && sector.top_stocks.map((stock) => {
                    const isStockUp = stock.change.startsWith('+');
                    return (
                      <button
                        key={stock.ticker}
                        type="button"
                        onClick={() => onSelectStock && onSelectStock(stock.ticker)}
                        className="mono"
                        style={{
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '3px',
                          padding: '3px 8px',
                          fontSize: '11px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          color: isStockUp ? 'var(--bull)' : 'var(--bear)',
                          transition: 'border-color 150ms ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border-strong)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border-subtle)';
                        }}
                      >
                        <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                          {stock.ticker.replace('.NS', '')}
                        </span>
                        <span>{stock.change}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
