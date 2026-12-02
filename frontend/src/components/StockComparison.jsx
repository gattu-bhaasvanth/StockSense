import React, { useState, useEffect } from 'react';
import { fetchApiJson, resolveTickerInput } from '../utils/api';
import { FRIENDLY_TICKER_ERROR } from '../utils/formatters';
import TickerAutocompleteInput from './TickerAutocompleteInput';

function getSentimentColor(sentiment) {
  const s = (sentiment || '').toLowerCase();
  if (s.includes('pos') || s.includes('bull')) return '#22c55e';
  if (s.includes('neg') || s.includes('bear')) return '#ef4444';
  return 'rgba(255, 255, 255, 0.6)';
}

export default function StockComparison({ initialTicker1 = '', onClose }) {
  const [stock1Input, setStock1Input] = useState('');
  const [stock2Input, setStock2Input] = useState('');
  const [btnHovered, setBtnHovered] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [comparisonData, setComparisonData] = useState(null);

  // Pre-fill ticker1 if user is already viewing a stock analysis
  useEffect(() => {
    if (initialTicker1 && !stock1Input) {
      setStock1Input(initialTicker1.toUpperCase());
    }
  }, [initialTicker1]);

  const handleCompare = async (e) => {
    if (e) e.preventDefault();

    if (!stock1Input.trim() || !stock2Input.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const [t1, t2] = await Promise.all([
        resolveTickerInput(stock1Input),
        resolveTickerInput(stock2Input),
      ]);
      if (!t1 || !t2) {
        throw new Error(FRIENDLY_TICKER_ERROR);
      }

      setStock1Input(t1);
      setStock2Input(t2);

      const data = await fetchApiJson(
        `/compare?ticker1=${encodeURIComponent(t1)}&ticker2=${encodeURIComponent(t2)}`
      );
      setComparisonData(data);
    } catch (err) {
      setError(err.message || FRIENDLY_TICKER_ERROR);
    } finally {
      setLoading(false);
    }
  };

  const renderStockColumn = (stockData, isWinner, isTie) => {
    if (!stockData) return null;

    const {
      ticker,
      company_name,
      current_price,
      price_change_pct,
      dominant_sentiment,
      sentiment,
      emotion_index,
      sentiment_distribution,
      average_credibility_score,
      credibility_score,
      scores,
    } = stockData;

    const isPos = price_change_pct != null && price_change_pct >= 0;
    const priceColor = isPos ? '#22c55e' : '#ef4444';
    const sent = (dominant_sentiment || sentiment || 'NEUTRAL').toUpperCase();
    const sentColor = getSentimentColor(sent);
    const emotionLabel = (emotion_index?.label || 'STABLE').toUpperCase();

    const formattedPrice = current_price != null
      ? `₹${Number(current_price).toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : '₹ --';

    const posPct = Number(sentiment_distribution?.positive ?? (scores?.positive ? scores.positive * 100 : 0));
    const neuPct = Number(sentiment_distribution?.neutral ?? (scores?.neutral ? scores.neutral * 100 : 0));
    const negPct = Number(sentiment_distribution?.negative ?? (scores?.negative ? scores.negative * 100 : 0));
    const netFinbertScore = posPct - negPct;
    const netScoreFormatted = `${netFinbertScore > 0 ? '+' : ''}${netFinbertScore.toFixed(1)}%`;
    const netScoreColor = netFinbertScore > 0 ? '#22c55e' : netFinbertScore < 0 ? '#ef4444' : 'rgba(255, 255, 255, 0.7)';

    const cred = average_credibility_score ?? credibility_score ?? 0.85;
    const credDisplay = typeof cred === 'number' ? (cred <= 1 ? (cred * 100).toFixed(0) + '%' : cred + '%') : cred;

    return (
      <div
        style={{
          flex: 1,
          padding: '20px',
          borderTop: isWinner ? '2px solid #6366f1' : '2px solid transparent',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          transition: 'border-color 150ms ease',
        }}
      >
        {/* Winner Badge or Alignment Placeholder */}
        <div style={{ minHeight: '14px', display: 'flex', alignItems: 'center' }}>
          {isWinner && (
            <span
              style={{
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: '#6366f1',
                textTransform: 'uppercase',
                fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
              }}
            >
              STRONGER SENTIMENT
            </span>
          )}
        </div>

        {/* Company Name & Ticker */}
        <div>
          <h3
            style={{
              color: '#ffffff',
              fontSize: '16px',
              fontWeight: 600,
              lineHeight: 1.3,
              margin: '0 0 4px 0',
            }}
          >
            {company_name || ticker}
          </h3>
          <span
            className="mono"
            style={{
              fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
              color: 'rgba(255, 255, 255, 0.4)',
              fontSize: '12px',
            }}
          >
            {ticker}
          </span>
        </div>

        {/* Price & 1D Change */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <span
            className="mono"
            style={{
              fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
              color: '#ffffff',
              fontSize: '1.4rem',
              fontWeight: 600,
            }}
          >
            {formattedPrice}
          </span>
          {price_change_pct != null && (
            <span
              className="mono"
              style={{
                fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                fontSize: '12px',
                fontWeight: 600,
                color: priceColor,
              }}
            >
              {isPos ? '+' : ''}{price_change_pct}%
            </span>
          )}
        </div>

        {/* Sentiment & Emotion */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ fontSize: '13px' }}>
            <span style={{ color: 'rgba(255, 255, 255, 0.5)', marginRight: '6px' }}>
              Sentiment:
            </span>
            <span style={{ color: sentColor, fontWeight: 600 }}>
              {sent}
            </span>
          </div>

          <div style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.4)' }}>
            <span style={{ marginRight: '6px' }}>Emotion:</span>
            <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>{emotionLabel}</span>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '4px',
              padding: '7px 10px',
              borderRadius: '4px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
            }}
          >
            <span style={{ color: 'rgba(255, 255, 255, 0.55)', fontSize: '11px' }}>
              Net FinBERT Score (Pos − Neg)
            </span>
            <span
              className="mono"
              style={{
                fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                fontSize: '13px',
                fontWeight: 700,
                color: netScoreColor,
              }}
            >
              {netScoreFormatted}
            </span>
          </div>
        </div>

        {/* Distribution Breakdown */}
        <div
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.04)',
            paddingTop: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'rgba(255, 255, 255, 0.4)', fontSize: '11px' }}>Positive</span>
            <span
              className="mono"
              style={{
                fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                fontSize: '12px',
                color: '#22c55e',
                fontWeight: 600,
              }}
            >
              {posPct.toFixed(1)}%
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'rgba(255, 255, 255, 0.4)', fontSize: '11px' }}>Neutral</span>
            <span
              className="mono"
              style={{
                fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                fontSize: '12px',
                color: 'rgba(255, 255, 255, 0.5)',
                fontWeight: 600,
              }}
            >
              {neuPct.toFixed(1)}%
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'rgba(255, 255, 255, 0.4)', fontSize: '11px' }}>Negative</span>
            <span
              className="mono"
              style={{
                fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                fontSize: '12px',
                color: '#ef4444',
                fontWeight: 600,
              }}
            >
              {negPct.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Source Credibility Score */}
        <div
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.04)',
            paddingTop: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ color: 'rgba(255, 255, 255, 0.4)', fontSize: '11px' }}>
            Source credibility score
          </span>
          <span
            className="mono"
            style={{
              fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
              fontSize: '12px',
              color: 'var(--accent-hover)',
              fontWeight: 600,
            }}
          >
            {credDisplay}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div
      className="comparison-panel"
      style={{
        backgroundColor: '#0a0a0a',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        borderRadius: '6px',
        padding: '24px',
        maxWidth: '840px',
        width: '100%',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
      }}
    >
      {/* Header Row: Section Label + Close button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          style={{
            fontSize: '10px',
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'rgba(255, 255, 255, 0.4)',
            fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
          }}
        >
          STOCK COMPARISON
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="Close comparison"
            style={{
              background: 'none',
              border: 'none',
              color: 'rgba(255, 255, 255, 0.4)',
              cursor: 'pointer',
              fontSize: '16px',
              lineHeight: 1,
              padding: '2px 4px',
              transition: 'color 120ms ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255, 255, 255, 0.4)')}
          >
            ✕
          </button>
        )}
      </div>

      {/* PART 1 — Compare Input */}
      <form onSubmit={handleCompare} style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            width: '100%',
            flexWrap: 'wrap',
          }}
        >
          {/* Stock 1 Input */}
          <div style={{ flex: 1, minWidth: '200px', display: 'flex' }}>
            <TickerAutocompleteInput
              value={stock1Input}
              onChange={setStock1Input}
              onSelectTicker={(sym) => setStock1Input(sym)}
              placeholder="Stock 1 ticker or company (e.g. TCS.NS)..."
              disabled={loading}
              height="48px"
              fontSize="14px"
            />
          </div>

          {/* "vs" Divider Text */}
          <span
            style={{
              color: 'rgba(255, 255, 255, 0.35)',
              fontSize: '13px',
              fontWeight: 600,
              fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
              padding: '0 4px',
            }}
          >
            vs
          </span>

          {/* Stock 2 Input */}
          <div style={{ flex: 1, minWidth: '200px', display: 'flex' }}>
            <TickerAutocompleteInput
              value={stock2Input}
              onChange={setStock2Input}
              onSelectTicker={(sym) => setStock2Input(sym)}
              placeholder="Stock 2 ticker or company (e.g. ITC Limited)..."
              disabled={loading}
              height="48px"
              fontSize="14px"
            />
          </div>
        </div>

        {/* Compare Button */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button
            type="submit"
            disabled={loading || !stock1Input.trim() || !stock2Input.trim()}
            onMouseEnter={() => setBtnHovered(true)}
            onMouseLeave={() => setBtnHovered(false)}
            style={{
              height: '44px',
              padding: '0 28px',
              borderRadius: '5px',
              background: btnHovered && !loading ? 'var(--accent-hover)' : 'var(--accent)',
              color: '#ffffff',
              border: 'none',
              fontFamily: 'var(--font-sans)',
              fontWeight: 500,
              fontSize: '14px',
              cursor: loading || !stock1Input.trim() || !stock2Input.trim() ? 'not-allowed' : 'pointer',
              opacity: loading || !stock1Input.trim() || !stock2Input.trim() ? 0.5 : 1,
              transition: 'background 120ms ease',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {loading ? 'Analyzing both stocks...' : 'Compare'}
          </button>
        </div>
      </form>

      {/* Loading state indicator */}
      {loading && (
        <div
          style={{
            padding: '28px 0',
            textAlign: 'center',
            color: 'rgba(255, 255, 255, 0.4)',
            fontSize: '13px',
            fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
          }}
        >
          Analyzing both stocks...
        </div>
      )}

      {/* Error state */}
      {error && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '6px',
            background: 'var(--bear-dim)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            color: '#fca5a5',
            fontSize: '12px',
          }}
        >
          {error}
        </div>
      )}

      {/* PART 2 — Comparison Results */}
      {!loading && comparisonData && comparisonData.ticker1 && comparisonData.ticker2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Two columns side-by-side with vertical divider */}
          <div
            style={{
              display: 'flex',
              border: '1px solid rgba(255, 255, 255, 0.04)',
              borderRadius: '6px',
              backgroundColor: 'rgba(255, 255, 255, 0.01)',
              overflow: 'hidden',
            }}
          >
            {/* Left Column (Stock 1) */}
            {renderStockColumn(
              comparisonData.ticker1,
              comparisonData.comparison?.sentiment_winner === comparisonData.ticker1?.ticker,
              comparisonData.comparison?.sentiment_winner === 'tie'
            )}

            {/* Vertical Divider */}
            <div style={{ width: '1px', backgroundColor: 'rgba(255, 255, 255, 0.06)' }} />

            {/* Right Column (Stock 2) */}
            {renderStockColumn(
              comparisonData.ticker2,
              comparisonData.comparison?.sentiment_winner === comparisonData.ticker2?.ticker,
              comparisonData.comparison?.sentiment_winner === 'tie'
            )}
          </div>

          {/* Verdict Box */}
          {comparisonData.comparison?.verdict && (
            <div
              style={{
                width: '100%',
                backgroundColor: 'rgba(99, 102, 241, 0.06)',
                border: '1px solid rgba(99, 102, 241, 0.15)',
                borderRadius: '6px',
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div
                style={{
                  color: '#ffffff',
                  fontSize: '14px',
                  lineHeight: 1.5,
                  fontWeight: 500,
                }}
              >
                {comparisonData.comparison.verdict}
              </div>
              <div
                style={{
                  color: 'rgba(255, 255, 255, 0.4)',
                  fontSize: '11px',
                  fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                }}
              >
                Based on FinBERT sentiment analysis of latest news headlines
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
