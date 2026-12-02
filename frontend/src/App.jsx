import React, { useState, useEffect } from 'react';
import useStockAnalysis from './hooks/useStockAnalysis';
import SearchBar from './components/SearchBar';
import StockHeader from './components/StockHeader';
import EmotionIndex from './components/EmotionIndex';
import SentimentChart from './components/SentimentChart';
import SentimentPie from './components/SentimentPie';
import NewsCard from './components/NewsCard';
import { isFinanceRelevant } from './utils/formatters';
import SectorHeatmap from './components/SectorHeatmap';
import SentimentHistory from './components/SentimentHistory';
import Watchlist from './components/Watchlist';
import StockComparison from './components/StockComparison';
import AnimatedBackground from './components/AnimatedBackground';

export default function App() {
  const {
    ticker,
    data,
    sectorData,
    history,
    loading,
    error,
    backendOnline,
    analyzeStock,
    refresh,
  } = useStockAnalysis('RELIANCE.NS');

  const [newsFilter, setNewsFilter] = useState('all');
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showCompare, setShowCompare] = useState(false);

  // Watchlist state initialized from localStorage
  const [watchlist, setWatchlist] = useState(() => {
    try {
      const saved = localStorage.getItem('stocksense_watchlist');
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  });

  // Sync watchlist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('stocksense_watchlist', JSON.stringify(watchlist));
    } catch (_) {}
  }, [watchlist]);

  const handleAnalyzeFromWatchlist = (sym) => {
    const inputEl = document.querySelector('input[placeholder*="Search Indian stock"]');
    if (inputEl) {
      const nativeSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )?.set;
      if (nativeSetter) {
        nativeSetter.call(inputEl, sym);
      } else {
        inputEl.value = sym;
      }
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      inputEl.dispatchEvent(new Event('change', { bubbles: true }));
    }
    analyzeStock(sym);
  };

  // Filter headlines: enforce English ASCII only + finance relevance + sentiment category
  const filteredHeadlines = (data?.headlines || []).filter((h) => {
    if (!h?.headline || /[^\x00-\x7F]/.test(h.headline) || !isFinanceRelevant(h.headline)) return false;
    if (newsFilter === 'all') return true;
    return (h.sentiment || '').toLowerCase() === newsFilter;
  });


  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-base)',
        position: 'relative',
      }}
    >
      <AnimatedBackground />
      {/* ── Top Navigation Bar: Pure black, 1px border-subtle ───────────── */}
      <header
        style={{
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
          backgroundColor: '#000000',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            padding: '16px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          {/* Logo & Tagline */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: '#ffffff',
                }}
              >
                StockSense
              </span>
              <span
                style={{
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)',
                  letterSpacing: '0.04em',
                }}
              >
                NSE · BSE
              </span>
            </div>
            <div
              style={{
                fontSize: '12px',
                color: 'var(--text-muted)',
                marginTop: '1px',
              }}
            >
              Sense the market before it moves.
            </div>
          </div>

          {/* Right Header Actions: Plain text buttons & 4px green dot */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            {/* Backend Status: 4px dot + plain text, no colored badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-muted)',
              }}
            >
              <span
                style={{
                  width: '4px',
                  height: '4px',
                  borderRadius: '50%',
                  backgroundColor: backendOnline ? 'var(--bull)' : 'var(--bear)',
                  display: 'inline-block',
                }}
              />
              <span>{backendOnline ? 'API Connected' : 'API Disconnected'}</span>
            </div>

            {/* History: Plain text button, no borders */}
            <button
              type="button"
              onClick={() => setShowHistoryModal(!showHistoryModal)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '12px',
                fontFamily: 'var(--font-sans)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 0',
                transition: 'color 120ms ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
            >
              <span>History</span>
              {history.length > 0 && (
                <span
                  className="mono"
                  style={{
                    color: 'var(--accent)',
                    fontSize: '11px',
                    fontWeight: 600,
                  }}
                >
                  ({history.length})
                </span>
              )}
            </button>

            {/* Compare Stocks button */}
            <button
              type="button"
              onClick={() => setShowCompare(!showCompare)}
              style={{
                background: showCompare ? 'rgba(99,102,241,0.1)' : 'transparent',
                border: `1px solid ${showCompare ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.15)'}`,
                color: showCompare ? 'rgba(99,102,241,0.9)' : 'rgba(255,255,255,0.7)',
                fontSize: '13px',
                fontWeight: 500,
                padding: '6px 14px',
                borderRadius: '5px',
                letterSpacing: '0.01em',
                cursor: 'pointer',
                transition: 'all 150ms ease',
                fontFamily: 'var(--font-sans)',
              }}
              onMouseEnter={(e) => {
                if (!showCompare) {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.35)';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.95)';
                } else {
                  e.currentTarget.style.borderColor = 'rgba(99,102,241,0.6)';
                }
              }}
              onMouseLeave={(e) => {
                if (!showCompare) {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.7)';
                } else {
                  e.currentTarget.style.borderColor = 'rgba(99,102,241,0.4)';
                }
              }}
            >
              <span>Compare Stocks</span>
            </button>

            {/* Refresh: Plain text button, no borders */}
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              title="Refresh analysis"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                fontSize: '12px',
                fontFamily: 'var(--font-sans)',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.4 : 1,
                padding: '4px 0',
                transition: 'color 120ms ease',
              }}
              onMouseEnter={(e) => {
                if (!loading) e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                if (!loading) e.currentTarget.style.color = 'var(--text-secondary)';
              }}
            >
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Container: Max 1200px, 40px section gaps ─────────────── */}
      <main
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '40px 24px',
          flex: 1,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: '40px',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* Search Bar with Indian Ticker Chips */}
        <div style={{ maxWidth: '640px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column' }}>
          <SearchBar
            currentTicker={ticker}
            onSearch={(t) => analyzeStock(t)}
            loading={loading}
          />
        </div>

        {/* Watchlist Panel: below trending chips, above stock results */}
        {watchlist && watchlist.length > 0 && (
          <Watchlist
            watchlist={watchlist}
            onRemove={(sym) => setWatchlist((prev) => prev.filter((i) => i.ticker !== sym))}
            onAnalyze={handleAnalyzeFromWatchlist}
          />
        )}

        {/* Stock Comparison: below the watchlist and above the main stock results */}
        {showCompare && (
          <StockComparison
            initialTicker1={ticker}
            onClose={() => setShowCompare(false)}
          />
        )}

        {/* Error State */}
        {error && (
          <div
            style={{
              padding: '16px 20px',
              borderRadius: '6px',
              background: 'var(--bear-dim)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#fca5a5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <strong style={{ display: 'block', color: '#fff', fontSize: '0.85rem' }}>Notice</strong>
              <span style={{ fontSize: '0.82rem' }}>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => analyzeStock(ticker)}
              style={{
                background: 'transparent',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#fff',
                borderRadius: '4px',
                padding: '4px 12px',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State Overlay */}
        {loading && !data && (
          <div style={{ textAlign: 'center', padding: '80px 20px' }}>
            <span className="spinner"></span>
            <h3 style={{ marginTop: '16px', fontSize: '1.1rem', color: 'var(--text-primary)' }}>
              Analyzing {ticker}...
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '11px', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
              Running FinBERT sentiment classification
            </p>
          </div>
        )}

        {/* Analyzed Stock Content: 40px gap between sections with smooth fade-in */}
        {data && (
          <div
            key={ticker}
            style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}
          >
            {/* Section 0: Stock Header with Price, Change, Sentiment & Contradictory Alert */}
            <div>
              <StockHeader
                data={data}
                watchlist={watchlist}
                setWatchlist={setWatchlist}
              />
            </div>

            {/* Section 1: Analytics Dashboard Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(12, 1fr)',
                gap: '20px',
              }}
            >
              {/* 7-Day Closing Price Chart (6 cols) */}
              <div style={{ gridColumn: 'span 6' }}>
                <SentimentChart
                  priceHistory={data.price_history}
                  ticker={data.ticker}
                />
              </div>

              {/* Market Emotion Index (3 cols) */}
              <div style={{ gridColumn: 'span 3' }}>
                <EmotionIndex emotionData={data.emotion_index} />
              </div>

              {/* Sentiment Donut Distribution (3 cols) */}
              <div style={{ gridColumn: 'span 3' }}>
                <SentimentPie
                  distribution={data.sentiment_distribution}
                  dominantSentiment={data.dominant_sentiment || data.sentiment}
                />
              </div>
            </div>

            {/* Section 2: 30-Day Sentiment History vs Price Chart & Daily Audit Table */}
            <div>
              <SentimentHistory
                ticker={ticker}
                priceHistory={data?.price_history}
              />
            </div>

            {/* Section 3: News Flow & XAI Catalyst Feed */}
            <div
              className="glass-panel"
              style={{ padding: '24px', borderRadius: '6px' }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                  marginBottom: '20px',
                }}
              >
                <div>
                  <span className="section-label">
                    Evidence
                  </span>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                    News Headlines & Keywords <span className="mono" style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)' }}>({filteredHeadlines.length})</span>
                  </h2>
                </div>

                {/* Filter Buttons: 12px, border-radius 4px, padding 5px 14px */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {['all', 'positive', 'neutral', 'negative'].map((f) => {
                    const isActive = newsFilter === f;
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setNewsFilter(f)}
                        style={{
                          textTransform: 'capitalize',
                          fontSize: '12px',
                          padding: '5px 14px',
                          borderRadius: '4px',
                          fontFamily: 'var(--font-sans)',
                          cursor: 'pointer',
                          background: isActive ? 'var(--accent-dim)' : 'transparent',
                          border: isActive ? '1px solid var(--accent)' : '1px solid var(--border-subtle)',
                          color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                          transition: 'all 120ms ease',
                        }}
                      >
                        {f === 'positive' ? 'Bullish' : f === 'negative' ? 'Bearish' : f}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Headlines List */}
              {filteredHeadlines.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '14px' }}>
                  {filteredHeadlines.map((item, idx) => (
                    <NewsCard key={idx} item={item} />
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)', fontSize: '13px' }}>
                  No headlines match the selected filter.
                </div>
              )}
            </div>

            {/* Section 4: 5 Indian Sectors Heatmap */}
            <div>
              <SectorHeatmap
                sectors={sectorData}
                onSelectStock={(sym) => analyzeStock(sym)}
                currentTicker={ticker}
              />
            </div>
          </div>
        )}

        {/* SQLite Sentiment History Modal */}
        {showHistoryModal && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.85)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 200,
              padding: '20px',
            }}
            onClick={() => setShowHistoryModal(false)}
          >
            <div
              style={{
                maxWidth: '680px',
                width: '100%',
                maxHeight: '80vh',
                overflowY: 'auto',
                padding: '24px',
                background: 'var(--bg-surface)',
                borderRadius: '6px',
                border: '1px solid var(--border-default)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
                <div>
                  <span className="section-label">Local Database</span>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                    Analysis History
                  </h2>
                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    Saved analyses from SQLite database
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    fontSize: '14px',
                    cursor: 'pointer',
                    padding: '4px',
                  }}
                >
                  ✕
                </button>
              </div>

              {history.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {history.map((record) => {
                    const isPos = (record.dominant_sentiment || '').toLowerCase() === 'positive';
                    return (
                      <div
                        key={record.id}
                        style={{
                          padding: '12px 14px',
                          borderRadius: '4px',
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-subtle)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          cursor: 'pointer',
                          transition: 'border-color 150ms ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border-strong)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border-subtle)';
                        }}
                        onClick={() => {
                          analyzeStock(record.ticker);
                          setShowHistoryModal(false);
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className="mono" style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.88rem' }}>
                              {record.ticker}
                            </span>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                              {record.company_name}
                            </span>
                          </div>
                          <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            ₹{record.current_price || '--'} · {record.headline_count} headlines · {new Date(record.created_at).toLocaleTimeString()}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 600,
                              letterSpacing: '0.08em',
                              padding: '2px 6px',
                              borderRadius: '3px',
                              background: 'transparent',
                              color: isPos ? 'var(--bull)' : 'var(--bear)',
                              border: `1px solid ${isPos ? 'var(--bull-dim)' : 'var(--bear-dim)'}`,
                              textTransform: 'uppercase',
                            }}
                          >
                            {record.dominant_sentiment}
                          </span>
                          <span className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {record.emotion_label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)', fontSize: '13px' }}>
                  No historical analyses recorded yet.
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ── Footer: Seamless dot-matrix extension with subtle white/10 divider ─ */}
      <footer
        style={{
          borderTop: '1px solid rgba(255, 255, 255, 0.10)',
          padding: '36px 24px',
          textAlign: 'center',
          backgroundColor: 'transparent',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div style={{ fontSize: '12px', color: '#ffffff', fontWeight: 600, letterSpacing: '-0.01em' }}>
          StockSense
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Sense the market before it moves.
        </div>
        <div className="mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          FinBERT NLP Financial Sentiment · Source Credibility Weighting · NSE / BSE Price History
        </div>
      </footer>
    </div>
  );
}
