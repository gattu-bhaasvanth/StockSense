import { useState, useEffect, useCallback } from 'react';
import { API_BASE, fetchApiJson } from '../utils/api';

export function useStockAnalysis(initialTicker = 'RELIANCE.NS') {
  const [ticker, setTicker] = useState(initialTicker);
  const [data, setData] = useState(null);
  const [sectorData, setSectorData] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [backendOnline, setBackendOnline] = useState(false);

  // Fetch Sector Intelligence
  const fetchSectors = useCallback(async () => {
    try {
      const json = await fetchApiJson('/sector-analysis');
      setSectorData(json.sectors || []);
    } catch (err) {
      console.warn('Could not fetch sector analysis from backend:', err.message);
    }
  }, []);

  // Fetch SQLite History
  const fetchHistory = useCallback(async () => {
    try {
      const json = await fetchApiJson('/history?limit=10');
      setHistory(Array.isArray(json) ? json : []);
    } catch (err) {
      console.warn('Could not fetch history from backend:', err.message);
    }
  }, []);

  // Analyze Stock
  const analyzeStock = useCallback(async (targetTicker) => {
    if (!targetTicker) return;
    const cleanTicker = targetTicker.trim().toUpperCase();
    setLoading(true);
    setError(null);

    try {
      const json = await fetchApiJson(`/analyze?ticker=${encodeURIComponent(cleanTicker)}`);
      
      // Filter out any headline containing non-ASCII characters
      if (json && Array.isArray(json.headlines)) {
        json.headlines = json.headlines.filter(
          (h) => h?.headline && /^[\x00-\x7F]*$/.test(h.headline)
        );
      }

      setData(json);
      setTicker(cleanTicker);
      setBackendOnline(true);

      // Refresh history silently after new analysis is saved to SQLite
      fetchHistory();
    } catch (err) {
      console.error(`Analysis failed for ${cleanTicker}:`, err);
      setError(err.message || 'Failed to fetch sentiment analysis.');
    } finally {
      setLoading(false);
    }
  }, [fetchHistory]);

  // Initial load
  useEffect(() => {
    // Check health
    fetch(`${API_BASE}/health`)
      .then((res) => {
        if (res.ok) setBackendOnline(true);
      })
      .catch(() => setBackendOnline(false));

    fetchSectors();
    fetchHistory();
    analyzeStock(initialTicker);
  }, [initialTicker, analyzeStock, fetchSectors, fetchHistory]);

  const refresh = useCallback(() => {
    analyzeStock(ticker);
    fetchSectors();
    fetchHistory();
  }, [ticker, analyzeStock, fetchSectors, fetchHistory]);

  return {
    ticker,
    data,
    sectorData,
    history,
    loading,
    error,
    backendOnline,
    analyzeStock,
    refresh,
    fetchHistory,
  };
}

export default useStockAnalysis;
