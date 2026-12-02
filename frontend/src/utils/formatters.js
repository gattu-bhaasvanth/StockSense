const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const TICKER_REGEX = /^[A-Z0-9.-]{1,15}$/;
export const FRIENDLY_TICKER_ERROR =
  'Please select or enter a valid stock ticker (e.g., ITC.NS, RELIANCE.NS).';

export const FINANCE_KEYWORDS = [
  'stock', 'share', 'market', 'nse', 'bse', 'sensex', 'nifty', 'rupee',
  'profit', 'revenue', 'earnings', 'quarter', 'investor', 'trading',
  'ipo', 'merger', 'acquisition', 'dividend', 'fiscal', 'gdp', 'rbi',
  'inflation', 'rate', 'fund', 'equity', 'debt', 'bond', 'company',
  'financial', 'economy', 'growth', 'loss', 'gain',
];

export function isFinanceRelevant(headline) {
  if (!headline) return false;
  const lower = headline.toLowerCase();
  return FINANCE_KEYWORDS.some((word) => lower.includes(word));
}

export function sanitizeExternalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '#';
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch (_) {
    // Reject malformed URLs
  }
  return '#';
}

export function formatDate(dateStr, includeYear = false) {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      return includeYear
        ? `${d} ${MONTH_NAMES[m] || ''} ${parts[0]}`
        : `${d} ${MONTH_NAMES[m] || ''}`;
    }
  } catch (_) {}
  return dateStr;
}

export function formatMMM_DD(dateStr) {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      return `${MONTH_NAMES[m] || ''} ${d}`;
    }
  } catch (_) {}
  return dateStr;
}

export function formatHHMM(createdAt) {
  if (!createdAt) return '';
  try {
    const dt = new Date(createdAt);
    if (!isNaN(dt.getTime())) {
      return dt.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
    }
  } catch (_) {}
  return '';
}

export function formatINR(value) {
  if (value === null || value === undefined || isNaN(Number(value))) {
    return '₹ --';
  }
  return `₹${Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function timeAgo(dateString) {
  if (!dateString) return '';
  try {
    const published = new Date(dateString);
    const now = new Date();
    const diffSecs = Math.floor((now - published) / 1000);
    if (diffSecs < 60) return 'Just now';
    const diffMins = Math.floor(diffSecs / 60);
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  } catch (_) {
    return dateString;
  }
}

