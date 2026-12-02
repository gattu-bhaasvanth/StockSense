import copy
import os
import threading
import time
from typing import Any, Dict, Optional, Tuple


class TTLCache:
    """Thread-safe in-memory TTL cache to prevent duplicate rapid upstream calls."""

    def __init__(self, ttl_seconds: int = 120, max_entries: int = 256) -> None:
        self.ttl_seconds = max(1, ttl_seconds)
        self.max_entries = max(16, max_entries)
        self._store: Dict[str, Tuple[float, Any]] = {}
        self._lock = threading.Lock()

    def get(self, key: str) -> Optional[Any]:
        now = time.monotonic()
        with self._lock:
            entry = self._store.get(key)
            if not entry:
                return None
            expires_at, value = entry
            if now >= expires_at:
                del self._store[key]
                return None
            return copy.deepcopy(value)

    def set(self, key: str, value: Any) -> None:
        now = time.monotonic()
        with self._lock:
            if len(self._store) >= self.max_entries:
                # Prune expired entries first; if still full, evict oldest expiry
                expired = [k for k, (exp, _) in self._store.items() if now >= exp]
                for k in expired:
                    del self._store[k]
                if len(self._store) >= self.max_entries:
                    oldest_key = min(self._store.items(), key=lambda item: item[1][0])[0]
                    del self._store[oldest_key]
            self._store[key] = (now + self.ttl_seconds, copy.deepcopy(value))

    def clear(self) -> None:
        with self._lock:
            self._store.clear()


_DEFAULT_TTL = int(os.getenv("CACHE_TTL_SECONDS", "120"))

analysis_cache = TTLCache(ttl_seconds=_DEFAULT_TTL, max_entries=256)
market_cache = TTLCache(ttl_seconds=_DEFAULT_TTL, max_entries=256)
news_cache = TTLCache(ttl_seconds=_DEFAULT_TTL, max_entries=256)

