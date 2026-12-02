import React, { useState } from 'react';
import { resolveTickerInput } from '../utils/api';
import TickerAutocompleteInput from './TickerAutocompleteInput';

const POPULAR_INDIAN_STOCKS = [
  { symbol: 'RELIANCE.NS', label: 'Reliance' },
  { symbol: 'TCS.NS', label: 'TCS' },
  { symbol: 'INFY.NS', label: 'Infosys' },
  { symbol: 'HDFCBANK.NS', label: 'HDFC Bank' },
  { symbol: 'TATAMOTORS.NS', label: 'Tata Motors' },
  { symbol: 'ICICIBANK.NS', label: 'ICICI Bank' },
  { symbol: 'SUNPHARMA.NS', label: 'Sun Pharma' },
  { symbol: 'SBIN.NS', label: 'SBI' },
];

export default function SearchBar({ currentTicker, onSearch, loading }) {
  const [inputVal, setInputVal] = useState('');
  const [btnHovered, setBtnHovered] = useState(false);
  const [isDropdownVisible, setIsDropdownVisible] = useState(false);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!inputVal.trim()) return;

    try {
      const resolved = await resolveTickerInput(inputVal);
      if (resolved) {
        setInputVal(resolved);
        onSearch(resolved);
        return;
      }
    } catch (_) {
      // Fallback to raw uppercased value so App displays friendly validation notice
    }

    const fallback = inputVal.trim().toUpperCase();
    setInputVal(fallback);
    onSearch(fallback);
  };

  const handleSelectStock = (symbol) => {
    setInputVal(symbol);
    onSearch(symbol);
  };

  const handleChipClick = (symbol) => {
    setInputVal(symbol);
    onSearch(symbol);
  };

  return (
    <div
      style={{
        maxWidth: '640px',
        width: '100%',
        margin: '0 auto',
        display: 'block',
        position: 'relative',
      }}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <TickerAutocompleteInput
          value={inputVal}
          onChange={setInputVal}
          onSelectTicker={handleSelectStock}
          onDropdownVisibilityChange={setIsDropdownVisible}
          placeholder="Search Indian stock (e.g. TCS.NS, RELIANCE, HDFCBANK)..."
          disabled={loading}
          height="52px"
          fontSize="15px"
          inputClassName="search-input"
        />

        {/* Analyze Button */}
        <button
          type="submit"
          disabled={loading}
          onMouseEnter={() => setBtnHovered(true)}
          onMouseLeave={() => setBtnHovered(false)}
          style={{
            height: '52px',
            padding: '0 20px',
            borderRadius: '5px',
            background: btnHovered && !loading ? 'var(--accent-hover)' : 'var(--accent)',
            color: '#ffffff',
            border: 'none',
            boxShadow: 'none',
            fontFamily: 'var(--font-sans)',
            fontWeight: 500,
            fontSize: '14px',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1,
            transition: 'background 120ms ease',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            whiteSpace: 'nowrap',
          }}
        >
          {loading ? 'Analyzing...' : 'Analyze'}
        </button>
      </form>

      {/* Ticker Chips (trending stocks): hidden when dropdown is open, reappear when closed */}
      {!isDropdownVisible && (
        <div className="trending-chips-wrapper" style={{ position: 'relative', width: '100%', marginTop: '14px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: '6px',
            }}
          >
            <span
              className="section-label"
              style={{ marginRight: '2px', color: 'var(--text-muted)', flexShrink: 0 }}
            >
              Trending:
            </span>
            {POPULAR_INDIAN_STOCKS.map((stock) => {
              const isActive = currentTicker === stock.symbol;
              return (
                <button
                  key={stock.symbol}
                  type="button"
                  onClick={() => handleChipClick(stock.symbol)}
                  disabled={loading}
                  style={{
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                    background: isActive ? 'var(--accent-dim)' : 'transparent',
                    border: isActive ? '1px solid var(--accent)' : '1px solid var(--border-subtle)',
                    color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                    fontSize: '12px',
                    borderRadius: '3px',
                    padding: '4px 10px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'border-color 150ms ease, color 150ms ease, background 150ms ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.borderColor = 'var(--border-strong)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.borderColor = 'var(--border-subtle)';
                  }}
                >
                  <span>{stock.label}</span>
                  <span className="mono" style={{ opacity: 0.7, fontSize: '11px' }}>
                    {stock.symbol.replace('.NS', '')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
