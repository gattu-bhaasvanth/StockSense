import React, { useId } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { formatDate } from '../utils/formatters';

export default function SentimentChart({ priceHistory = [], ticker = '' }) {
  const gradientId = `priceArea-${useId().replace(/:/g, '')}`;

  if (!priceHistory || priceHistory.length === 0) {
    return (
      <div className="glass-panel analytics-card" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
        No price history available.
      </div>
    );
  }

  // Calculate high, low, trend
  const closes = priceHistory.map((p) => p.close);
  const minPrice = Math.min(...closes);
  const maxPrice = Math.max(...closes);
  const padding = (maxPrice - minPrice) * 0.1 || 10;
  const yDomainMin = Math.floor(minPrice - padding);
  const yDomainMax = Math.ceil(maxPrice + padding);

  const startPrice = closes[0];
  const endPrice = closes[closes.length - 1];
  const priceDiff = endPrice - startPrice;
  const strokeColor = priceDiff > 0 ? '#22c55e' : priceDiff < 0 ? '#ef4444' : '#6366f1';
  const activeGlowColor = priceDiff > 0
    ? 'rgba(34, 197, 94, 0.35)'
    : priceDiff < 0
    ? 'rgba(239, 68, 68, 0.35)'
    : 'rgba(99, 102, 241, 0.35)';
  const priceChangePct7d = startPrice > 0 ? ((priceDiff / startPrice) * 100).toFixed(2) : '0.00';

  const chartData = priceHistory.map((item) => ({
    date: item.date,
    fullDate: formatDate(item.date, true),
    formattedDate: formatDate(item.date),
    price: item.close,
  }));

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
      {/* Chart Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div>
          <span className="section-label">
            PRICE ACTION
          </span>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px' }}>
            7-Day Closing Price
          </h2>
        </div>

        {/* Quick Range Stats & Price Change */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ textAlign: 'right' }}>
            <span className="mono" style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block' }}>7D LOW</span>
            <span className="mono" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              ₹{minPrice.toLocaleString('en-IN')}
            </span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span className="mono" style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block' }}>7D HIGH</span>
            <span className="mono" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              ₹{maxPrice.toLocaleString('en-IN')}
            </span>
          </div>
          <span
            className="mono"
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: strokeColor,
            }}
          >
            {priceDiff > 0 ? '+' : ''}{priceChangePct7d}% (7D)
          </span>
        </div>
      </div>

      {/* Recharts Container */}
      <div style={{ width: '100%', height: 260, position: 'relative', userSelect: 'none', WebkitUserSelect: 'none' }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            key={`${ticker}-${priceHistory.length}`}
            data={chartData}
            margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
            style={{ cursor: 'crosshair' }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity={0.28} />
                <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
              </linearGradient>
            </defs>

            {/* Grid lines: rgba(255,255,255,0.03) */}
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.03)" vertical={false} />

            <XAxis
              dataKey="formattedDate"
              stroke="transparent"
              tick={{ fontSize: 11, fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}
              tickLine={false}
              axisLine={{ stroke: 'rgba(255, 255, 255, 0.04)' }}
            />

            <YAxis
              domain={[yDomainMin, yDomainMax]}
              stroke="transparent"
              tick={{ fontSize: 11, fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val) => `₹${val}`}
            />

            <Tooltip
              trigger="hover"
              cursor={{
                stroke: 'rgba(255, 255, 255, 0.14)',
                strokeWidth: 1,
                strokeDasharray: '4 4',
              }}
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const point = payload[0].payload;
                return (
                  <div
                    className="mono"
                    style={{
                      background: 'rgba(13, 15, 20, 0.96)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '6px',
                      padding: '8px 12px',
                      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.65)',
                      backdropFilter: 'blur(8px)',
                    }}
                  >
                    <div style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.55)', marginBottom: '3px' }}>
                      {point.fullDate || point.date}
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#ffffff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: strokeColor, display: 'inline-block' }} />
                      <span>
                        ₹{Number(point.price).toLocaleString('en-IN', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  </div>
                );
              }}
            />

            <Area
              type="monotone"
              dataKey="price"
              name="Price"
              stroke={strokeColor}
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              fillOpacity={1}
              baseValue={yDomainMin}
              dot={{ fill: strokeColor, r: 3, strokeWidth: 0 }}
              activeDot={{
                r: 5,
                fill: strokeColor,
                stroke: activeGlowColor,
                strokeWidth: 8,
              }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Clean Footer Label */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 'auto',
          paddingTop: '8px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-muted)',
        }}
      >
        <span>NSE Daily Closing Price (INR)</span>
      </div>
    </div>
  );
}
