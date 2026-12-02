import { FRIENDLY_TICKER_ERROR, TICKER_REGEX } from './formatters';

export const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8001').replace(/\/+$/, '');

export function formatFriendlyApiError(status, detail) {
  const raw = typeof detail === 'string'
    ? detail
    : Array.isArray(detail)
    ? detail.map((d) => d?.msg || '').join(' ')
    : '';

  if (
    status === 422 ||
    /string should match pattern|string should have at most|invalid ticker/i.test(raw)
  ) {
    return FRIENDLY_TICKER_ERROR;
  }

  return raw || `Server responded with status ${status}`;
}

export async function fetchApiJson(path, options = {}) {
  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  const res = await fetch(url, options);

  if (!res.ok) {
    let detail = '';
    try {
      const errJson = await res.json();
      if (errJson && errJson.detail !== undefined) {
        detail = errJson.detail;
      }
    } catch (_) {
      // Ignore invalid JSON error bodies
    }
    throw new Error(formatFriendlyApiError(res.status, detail));
  }

  return res.json();
}

export async function resolveTickerInput(rawInput) {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return null;

  const upper = trimmed.toUpperCase();
  // Explicit exchange-qualified ticker already matching backend pattern
  if (upper.includes('.') && TICKER_REGEX.test(upper)) {
    return upper;
  }

  // Attempt company-name / symbol resolution via /search
  try {
    const matches = await fetchApiJson(`/search?q=${encodeURIComponent(trimmed)}`);
    if (Array.isArray(matches) && matches.length > 0 && matches[0]?.ticker) {
      const resolved = String(matches[0].ticker).trim().toUpperCase();
      if (TICKER_REGEX.test(resolved)) {
        return resolved;
      }
    }
  } catch (_) {
    // Fall through to direct ticker normalization
  }

  const candidate = !upper.includes('.') && !upper.includes(':') ? `${upper}.NS` : upper;
  if (TICKER_REGEX.test(candidate)) {
    return candidate;
  }

  throw new Error(FRIENDLY_TICKER_ERROR);
}
