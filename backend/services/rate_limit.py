import os
import threading
import time
from collections import defaultdict
from typing import Dict, List

from fastapi import HTTPException

_LOCK = threading.Lock()
_REQUEST_COUNTS: Dict[str, List[float]] = defaultdict(list)


def check_rate_limit(
    ip: str,
    limit: int = int(os.getenv("RATE_LIMIT_REQUESTS", "30")),
    window: int = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60")),
) -> None:
    """Thread-safe sliding-window IP rate limiter."""
    now = time.monotonic()
    with _LOCK:
        active = [ts for ts in _REQUEST_COUNTS[ip] if now - ts < window]
        if len(active) >= limit:
            _REQUEST_COUNTS[ip] = active
            raise HTTPException(status_code=429, detail="Too many requests. Please wait a minute.")
        active.append(now)
        _REQUEST_COUNTS[ip] = active

        # Periodically prune stale IP keys so memory stays bounded
        if len(_REQUEST_COUNTS) > 1000:
            stale = [
                k for k, timestamps in _REQUEST_COUNTS.items()
                if not timestamps or now - timestamps[-1] >= window
            ]
            for k in stale:
                del _REQUEST_COUNTS[k]

