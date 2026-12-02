import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { fetchApiJson } from '../utils/api';
import { formatHHMM, formatMMM_DD } from '../utils/formatters';

export default function SentimentHistory({ ticker, priceHistory = [] }) {
  const [historyRecords, setHistoryRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!ticker) {
      setHistoryRecords([]);
      return;
    }

    let isMounted = true;
    setLoading(true);

    const cleanTicker = ticker.trim().toUpperCase();
    fetchApiJson(`/history?ticker=${encodeURIComponent(cleanTicker)}&days=30`)
      .then((data) => {
        if (isMounted) {
          setHistoryRecords(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('[SentimentHistory] Failed to load history:', err);
        if (isMounted) {
          setHistoryRecords([]);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [ticker]);

  // Requirement: Only render if history has 2 or more records.
  // If fewer than 2 records, render nothing (return null).
  if (loading || !historyRecords || historyRecords.length < 2) {
    return null;
  }

  // Build price lookup from priceHistory prop
  const priceMap = {};
  if (Array.isArray(priceHistory)) {
    priceHistory.forEach((p) => {
      if (p && p.date && p.close != null) {
        priceMap[p.date] = Number(p.close);
      }
    });
  }

  // Sort history chronologically (including intraday timestamps)
  const sortedRecords = [...historyRecords].sort((a, b) => {
    const keyA = a.created_at || a.date || '';
    const keyB = b.created_at || b.date || '';
    return keyA.localeCompare(keyB);
  });

  // Deduplicate by date (take latest record per day)
  const byDateMap = {};
  for (const item of sortedRecords) {
    const d = item.date || (item.created_at ? item.created_at.slice(0, 10) : null);
    if (!d) continue;
    byDateMap[d] = item;
  }

  let uniqueRecords = Object.values(byDateMap);
  if (uniqueRecords.length < 2) {
    uniqueRecords = sortedRecords;
  }

  if (uniqueRecords.length < 2) {
    return null;
  }

  // Detect calendar dates with multiple points so X-axis shows HH:mm instead of repeating the date
  const dateCounts = {};
  uniqueRecords.forEach((item) => {
    const d = item.date || (item.created_at ? item.created_at.slice(0, 10) : '');
    if (d) dateCounts[d] = (dateCounts[d] || 0) + 1;
  });

  // Merge sentiment history and price history by date.
  // Each data point needs BOTH sentiment_score AND price.
  const chartData = uniqueRecords.map((item) => {
    const itemDate = item.date || (item.created_at ? item.created_at.slice(0, 10) : '');

    // For each record, find matching price from priceHistory prop by matching date strings
    let matchedPrice = null;
    if (Array.isArray(priceHistory) && priceHistory.length > 0) {
      const exact = priceHistory.find((p) => p && p.date === itemDate && p.close != null);
      if (exact) {
        matchedPrice = Number(exact.close);
      } else {
        // If no exact date match, use the closest date
        const recTime = new Date(itemDate).getTime();
        let minDiff = Infinity;
        for (const p of priceHistory) {
          if (p && p.date && p.close != null && !isNaN(p.close)) {
            const pTime = new Date(p.date).getTime();
            const diff = Math.abs(recTime - pTime);
            if (diff < minDiff) {
              minDiff = diff;
              matchedPrice = Number(p.close);
            }
          }
        }
      }
    }

    if ((matchedPrice == null || isNaN(matchedPrice)) && item.current_price != null) {
      matchedPrice = Number(item.current_price);
    }

    const hasMultipleOnSameDay = (dateCounts[itemDate] || 0) > 1;
    const timeLabel = hasMultipleOnSameDay ? formatHHMM(item.created_at) : '';

    return {
      date: timeLabel || formatMMM_DD(itemDate),
      sentiment_score: Number(item.sentiment_score ?? 0),
      price: Math.round(Number(matchedPrice || 0)),
    };
  });

  // Calculate sentiment trend: first vs last sentiment score
  const firstScore = Number(chartData[0].sentiment_score ?? 0);
  const lastScore = Number(chartData[chartData.length - 1].sentiment_score ?? 0);
  const trendDiff = lastScore - firstScore;

  let trend = 'STABLE';
  let trendColor = 'var(--accent)';
  if (trendDiff > 0.05) {
    trend = 'IMPROVING';
    trendColor = 'var(--bull)'; // #22c55e
  } else if (trendDiff < -0.05) {
    trend = 'DECLINING';
    trendColor = 'var(--bear)'; // #ef4444
  }

  return (
    <div
      style={{
        backgroundColor: '#0a0a0a',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        borderRadius: '6px',
        padding: '24px',
      }}
    >
      {/* Section Header */}
      <div style={{ marginBottom: '16px' }}>
        <span
          className="section-label"
          style={{
            fontSize: '10px',
            fontWeight: 500,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'var(--text-muted)',
            display: 'block',
          }}
        >
          SENTIMENT HISTORY
        </span>
        <p
          style={{
            fontSize: '12px',
            color: 'rgba(255, 255, 255, 0.3)',
            marginTop: '2px',
          }}
        >
          Sentiment score vs price — saved analyses
        </p>
      </div>

      {/* ComposedChart container: 260px height */}
      <div style={{ width: '100%', height: 260, position: 'relative', userSelect: 'none', WebkitUserSelect: 'none' }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            style={{ cursor: 'crosshair' }}
          >
            {/* Grid (no yAxisId) */}
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255, 255, 255, 0.03)"
              vertical={false}
            />

            {/* Neutral Reference line at 0 */}
            <ReferenceLine
              y={0}
              yAxisId="left"
              stroke="rgba(255, 255, 255, 0.15)"
              strokeDasharray="3 3"
            />

            {/* X Axis: Dates in MMM DD format e.g. "Oct 15" */}
            <XAxis
              dataKey="date"
              stroke="transparent"
              tick={{
                fontSize: 11,
                fill: 'rgba(255, 255, 255, 0.3)',
                fontFamily: 'var(--font-mono)',
              }}
              tickLine={false}
              axisLine={{ stroke: 'rgba(255, 255, 255, 0.04)' }}
            />

            {/* 1. Left YAxis */}
            <YAxis
              yAxisId="left"
              domain={[-1, 1]}
              tickCount={5}
              stroke="transparent"
              tick={{
                fontSize: 11,
                fill: 'rgba(255, 255, 255, 0.3)',
                fontFamily: 'var(--font-mono)',
              }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => v.toFixed(1)}
            />

            {/* 2. Right YAxis */}
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={['auto', 'auto']}
              stroke="transparent"
              tick={{
                fontSize: 11,
                fill: 'rgba(255, 255, 255, 0.3)',
                fontFamily: 'var(--font-mono)',
              }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `₹${v.toLocaleString('en-IN')}`}
            />

            {/* Tooltip (no yAxisId) */}
            <Tooltip
              trigger="hover"
              contentStyle={{
                background: '#111111',
                border: '1px solid rgba(255,255,255,0.10)',
                borderRadius: '6px',
                fontSize: '12px',
                color: '#ffffff',
                fontFamily: 'JetBrains Mono, monospace',
                padding: '8px 12px',
              }}
              labelStyle={{
                color: 'rgba(255,255,255,0.5)',
                fontSize: '11px',
                marginBottom: '4px',
              }}
              formatter={(value, name) => {
                if (name === 'Sentiment Score' || name === 'sentiment_score') {
                  const num = Number(value);
                  return [num > 0 ? `+${num.toFixed(2)}` : num.toFixed(2), name];
                }
                return [
                  `₹${Number(value).toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`,
                  name,
                ];
              }}
              cursor={{
                stroke: 'rgba(255,255,255,0.12)',
                strokeWidth: 1,
                strokeDasharray: '4 4',
              }}
            />

            {/* Legend at bottom (no yAxisId) */}
            <Legend
              verticalAlign="bottom"
              height={32}
              wrapperStyle={{
                paddingTop: '6px',
                fontSize: '11px',
                fontFamily: 'var(--font-mono)',
              }}
              iconType="circle"
              iconSize={8}
            />

            {/* 3. Sentiment Line */}
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="sentiment_score"
              name="Sentiment Score"
              stroke="#6366f1"
              strokeWidth={2}
              dot={{ fill: '#6366f1', r: 3, strokeWidth: 0 }}
              activeDot={{
                r: 5,
                fill: '#6366f1',
                stroke: 'rgba(99,102,241,0.4)',
                strokeWidth: 8,
              }}
              isAnimationActive={false}
            />

            {/* 4. Price Line */}
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="price"
              name="Price (₹)"
              stroke="#22c55e"
              strokeWidth={2}
              dot={{ fill: '#22c55e', r: 3, strokeWidth: 0 }}
              activeDot={{ 
                r: 5, 
                fill: '#22c55e', 
                stroke: 'rgba(34,197,94,0.4)', 
                strokeWidth: 8,
              }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Small summary row below chart */}
      <div
        style={{
          marginTop: '16px',
          fontSize: '12px',
          fontFamily: 'var(--font-mono)',
          color: 'rgba(255, 255, 255, 0.45)',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          paddingTop: '8px',
          borderTop: '1px solid rgba(255, 255, 255, 0.04)',
        }}
      >
        <span>{historyRecords.length} analyses saved · Sentiment trend:</span>
        <span
          style={{
            fontWeight: 600,
            color: trendColor,
            letterSpacing: '0.04em',
          }}
        >
          {trend}
        </span>
      </div>
    </div>
  );
}
