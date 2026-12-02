import React, { useState, useEffect, useRef } from 'react';
import { fetchApiJson } from '../utils/api';

export default function TickerAutocompleteInput({
  value,
  onChange,
  onSelectTicker,
  onDropdownVisibilityChange,
  placeholder = 'Search ticker or company...',
  disabled = false,
  height = '48px',
  inputClassName = '',
  fontSize = '14px',
}) {
  const [isFocused, setIsFocused] = useState(false);
  const [results, setResults] = useState([]);
  const [isLoadingResults, setIsLoadingResults] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [hoveredIndex, setHoveredIndex] = useState(-1);

  const containerRef = useRef(null);
  const skipSearchRef = useRef(false);
  const isFocusedRef = useRef(false);

  const isDropdownVisible = isOpen && (value || '').trim().length >= 2;

  useEffect(() => {
    if (onDropdownVisibilityChange) {
      onDropdownVisibilityChange(isDropdownVisible);
    }
  }, [isDropdownVisible, onDropdownVisibilityChange]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }

    if (!isFocusedRef.current) {
      return;
    }

    const trimmed = (value || '').trim();
    if (trimmed.length < 2) {
      setResults([]);
      setIsLoadingResults(false);
      setIsOpen(false);
      setSelectedIndex(-1);
      return;
    }

    setIsLoadingResults(true);
    setIsOpen(true);
    setSelectedIndex(-1);

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await fetchApiJson(`/search?q=${encodeURIComponent(trimmed)}`);
        if (!cancelled) {
          setResults(Array.isArray(data) ? data.slice(0, 8) : []);
        }
      } catch (_) {
        if (!cancelled) {
          setResults([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingResults(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value]);

  const handleSelect = (symbol) => {
    const clean = String(symbol || '').trim().toUpperCase();
    skipSearchRef.current = true;
    onChange(clean);
    setIsOpen(false);
    setResults([]);
    setSelectedIndex(-1);
    if (onSelectTicker) {
      onSelectTicker(clean);
    }
  };

  const handleClear = () => {
    onChange('');
    setIsOpen(false);
    setResults([]);
    setSelectedIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (!isDropdownVisible) {
      if (e.key === 'ArrowDown' && (value || '').trim().length >= 2) {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
    } else if (e.key === 'Enter') {
      if (selectedIndex >= 0 && results[selectedIndex]) {
        e.preventDefault();
        handleSelect(results[selectedIndex].ticker);
      } else {
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setSelectedIndex(-1);
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', flex: 1 }}>
      <input
        className={inputClassName}
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        onFocus={() => {
          isFocusedRef.current = true;
          setIsFocused(true);
          if ((value || '').trim().length >= 2) {
            setIsOpen(true);
          }
        }}
        onBlur={() => {
          isFocusedRef.current = false;
          setIsFocused(false);
        }}
        style={{
          width: '100%',
          height,
          padding: '0 38px 0 16px',
          background: 'var(--bg-surface)',
          border: isFocused
            ? '1px solid var(--accent)'
            : '1px solid var(--border-default)',
          borderRadius: isDropdownVisible ? '6px 6px 0 0' : '6px',
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-sans)',
          fontSize,
          outline: 'none',
          boxShadow: isFocused ? '0 0 0 3px var(--accent-dim)' : 'none',
          transition: 'border-color 150ms ease, box-shadow 150ms ease, border-radius 100ms ease',
        }}
      />

      {value && (
        <button
          type="button"
          onClick={handleClear}
          style={{
            position: 'absolute',
            right: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            fontSize: '14px',
          }}
          title="Clear input"
        >
          ✕
        </button>
      )}

      {isDropdownVisible && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            width: '100%',
            backgroundColor: '#111111',
            border: '1px solid rgba(255, 255, 255, 0.10)',
            borderTop: 'none',
            borderRadius: '0 0 6px 6px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
            zIndex: 100,
            maxHeight: '320px',
            overflowY: 'auto',
          }}
        >
          {isLoadingResults && (
            <div
              style={{
                padding: '16px',
                textAlign: 'center',
                color: 'rgba(255, 255, 255, 0.4)',
                fontSize: '12px',
                fontFamily: 'var(--font-sans)',
              }}
            >
              Searching...
            </div>
          )}

          {!isLoadingResults && results.length === 0 && (
            <div
              style={{
                padding: '16px',
                textAlign: 'center',
                color: 'rgba(255, 255, 255, 0.4)',
                fontSize: '12px',
                fontFamily: 'var(--font-sans)',
              }}
            >
              No stocks found for '{(value || '').trim()}'
            </div>
          )}

          {!isLoadingResults &&
            results.map((item, idx) => {
              const isSelected = selectedIndex === idx;
              const isHovered = hoveredIndex === idx;
              const bg = isSelected
                ? 'rgba(99, 102, 241, 0.1)'
                : isHovered
                ? 'rgba(255, 255, 255, 0.04)'
                : 'transparent';

              return (
                <div
                  key={item.ticker}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(item.ticker);
                  }}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(-1)}
                  style={{
                    padding: idx === 0 ? '12px 16px 10px 16px' : '10px 16px',
                    borderTop: idx === 0 ? 'none' : '1px solid rgba(255, 255, 255, 0.04)',
                    backgroundColor: bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    transition: 'background-color 80ms ease',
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
                    {item.ticker}
                  </span>
                  <span
                    style={{
                      color: 'rgba(255, 255, 255, 0.5)',
                      fontSize: '12px',
                      marginLeft: '12px',
                      textAlign: 'right',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '360px',
                    }}
                    title={item.name}
                  >
                    {item.name}
                  </span>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
