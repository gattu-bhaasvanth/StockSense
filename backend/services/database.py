import logging
import math
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import HTTPException

logger = logging.getLogger("stocksense.db")

DB_PATH = str(Path(__file__).resolve().parent.parent / "stocksense.db")


def safe_float(val: Any, default: Optional[float] = 0.0) -> Optional[float]:
    if val is None:
        return default
    try:
        f = float(val)
        return default if math.isnan(f) or math.isinf(f) else f
    except (ValueError, TypeError):
        return default


def init_db() -> None:
    conn = sqlite3.connect(DB_PATH)
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS sentiment_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticker TEXT NOT NULL,
                company_name TEXT NOT NULL,
                current_price REAL,
                price_change_pct REAL,
                dominant_sentiment TEXT NOT NULL,
                positive_score REAL,
                negative_score REAL,
                neutral_score REAL,
                emotion_label TEXT,
                emotion TEXT,
                emotion_score INTEGER,
                sentiment_score REAL,
                weighted_score REAL,
                headline_count INTEGER,
                date TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        cursor.execute("PRAGMA table_info(sentiment_history)")
        existing_cols = {col[1] for col in cursor.fetchall()}
        if "sentiment_score" not in existing_cols:
            cursor.execute("ALTER TABLE sentiment_history ADD COLUMN sentiment_score REAL")
        if "weighted_score" not in existing_cols:
            cursor.execute("ALTER TABLE sentiment_history ADD COLUMN weighted_score REAL")
        if "emotion" not in existing_cols:
            cursor.execute("ALTER TABLE sentiment_history ADD COLUMN emotion TEXT")
        if "date" not in existing_cols:
            cursor.execute("ALTER TABLE sentiment_history ADD COLUMN date TEXT")

        cursor.execute(
            """
            UPDATE sentiment_history
            SET
                sentiment_score = ROUND(COALESCE(sentiment_score, positive_score - negative_score), 4),
                weighted_score = ROUND(COALESCE(weighted_score, positive_score - negative_score), 4),
                emotion = COALESCE(emotion, emotion_label, 'Stable'),
                date = COALESCE(date, substr(created_at, 1, 10))
            WHERE sentiment_score IS NULL OR weighted_score IS NULL OR emotion IS NULL OR date IS NULL
            """
        )
        conn.commit()
    finally:
        conn.close()


def save_sentiment_history(data: Dict[str, Any]) -> None:
    conn = None
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        now_utc = datetime.now(timezone.utc)
        created_at_val = data.get("created_at") or now_utc.isoformat()
        date_val = data.get("date") or created_at_val[:10]

        sentiment_score_val = data.get("sentiment_score")
        if sentiment_score_val is None:
            pos = safe_float(data.get("positive_score"), 0.0) or 0.0
            neg = safe_float(data.get("negative_score"), 0.0) or 0.0
            sentiment_score_val = round(pos - neg, 4)
        else:
            sentiment_score_val = round(float(sentiment_score_val), 4)
        sentiment_score_val = max(-1.0, min(1.0, sentiment_score_val))

        weighted_score_val = data.get("weighted_score")
        if weighted_score_val is None:
            weighted_score_val = sentiment_score_val
        else:
            weighted_score_val = round(float(weighted_score_val), 4)

        emotion_val = data.get("emotion") or data.get("emotion_label") or "Stable"

        cursor.execute(
            """
            INSERT INTO sentiment_history (
                ticker, company_name, current_price, price_change_pct,
                dominant_sentiment, positive_score, negative_score,
                neutral_score, emotion_label, emotion, emotion_score,
                sentiment_score, weighted_score,
                headline_count, date, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                data["ticker"],
                data["company_name"],
                safe_float(data.get("current_price")),
                safe_float(data.get("price_change_pct"), None),
                data["dominant_sentiment"],
                safe_float(data["positive_score"]),
                safe_float(data["negative_score"]),
                safe_float(data["neutral_score"]),
                data.get("emotion_label"),
                emotion_val,
                data.get("emotion_score"),
                sentiment_score_val,
                weighted_score_val,
                data.get("headline_count", 0),
                date_val,
                created_at_val,
            ),
        )
        conn.commit()
    except Exception:
        logger.exception("Failed saving sentiment history record")
    finally:
        if conn is not None:
            conn.close()


def get_sentiment_history(
    ticker: Optional[str] = None,
    days: Optional[int] = None,
    limit: Optional[int] = None,
) -> List[Dict[str, Any]]:
    conn = None
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()

        query = "SELECT * FROM sentiment_history WHERE 1=1"
        params: List[Any] = []

        if ticker:
            query += " AND ticker = ?"
            params.append(ticker)

        if days is not None and days > 0:
            cutoff_date = (datetime.now(timezone.utc) - timedelta(days=days)).strftime("%Y-%m-%d")
            query += " AND (COALESCE(date, substr(created_at, 1, 10)) >= ?)"
            params.append(cutoff_date)

        if days is not None:
            query += " ORDER BY COALESCE(date, substr(created_at, 1, 10)) ASC, id ASC"
            effective_limit = limit if limit is not None else max(days * 5, 100)
        else:
            query += " ORDER BY id DESC"
            effective_limit = limit if limit is not None else 20

        query += " LIMIT ?"
        params.append(int(effective_limit))

        cursor.execute(query, tuple(params))
        rows = cursor.fetchall()

        results: List[Dict[str, Any]] = []
        for row in rows:
            r = dict(row)
            pos = safe_float(r.get("positive_score"), 0.0) or 0.0
            neg = safe_float(r.get("negative_score"), 0.0) or 0.0
            calc_sentiment = round(pos - neg, 4)

            score = r.get("sentiment_score")
            if score is None:
                score = calc_sentiment
            else:
                score = round(float(score), 4)
            score = max(-1.0, min(1.0, score))

            w_score = r.get("weighted_score")
            if w_score is None:
                w_score = score
            else:
                w_score = round(float(w_score), 4)

            created_at_str = str(r.get("created_at") or "")
            date_val = r.get("date")
            if not date_val or len(str(date_val)) < 10:
                date_val = created_at_str[:10] if len(created_at_str) >= 10 else datetime.now(timezone.utc).strftime("%Y-%m-%d")

            emotion_val = r.get("emotion") or r.get("emotion_label") or "Stable"

            r["date"] = date_val
            r["sentiment_score"] = score
            r["emotion"] = emotion_val
            r["weighted_score"] = w_score
            results.append(r)

        return results
    except Exception:
        logger.exception("Database query failed while loading sentiment history")
        raise HTTPException(status_code=500, detail="Unable to retrieve sentiment history.")
    finally:
        if conn is not None:
            conn.close()

