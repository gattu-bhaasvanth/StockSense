import concurrent.futures
import logging
import math
import re
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import HTTPException

from schemas.stock import sanitize_ticker
from services.cache import analysis_cache
from services.database import safe_float, save_sentiment_history
from services.market_data import get_stock_data
from services.news_service import fetch_news, get_source_credibility

logger = logging.getLogger("stocksense.sentiment")

# Shared model state — populated once at startup in lifespan
finbert_state: Dict[str, Any] = {}

POSITIVE_KEYWORDS = [
    "profit", "revenue", "growth", "gain", "rise",
    "surge", "rally", "beat", "record", "strong",
    "expand", "upgrade", "buy", "invest", "positive",
    "earnings", "dividend", "acquisition", "launch",
    "deal", "partnership", "win", "high", "boost",
    "recovery", "rebound", "bullish", "outperform",
]

NEGATIVE_KEYWORDS = [
    "loss", "fall", "drop", "decline", "weak", "miss",
    "downgrade", "sell", "debt", "risk", "cut", "low",
    "layoff", "fraud", "warning", "default", "crash",
    "bearish", "underperform", "withdraw", "penalty",
    "fine", "probe", "investigation", "concern", "down",
]

NEUTRAL_KEYWORDS = [
    "result", "quarter", "report", "announce", "meet",
    "plan", "target", "forecast", "guidance", "review",
    "update", "change", "hold", "merge", "appoint",
    "ipo", "listing", "stake", "shares", "market",
    "sensex", "nifty", "index", "trading", "rupee",
]

POSITIVE_SET = set(POSITIVE_KEYWORDS)
NEGATIVE_SET = set(NEGATIVE_KEYWORDS)
NEUTRAL_SET = set(NEUTRAL_KEYWORDS)


def extract_xai_keywords(headline: str, dominant_sentiment: str) -> List[str]:
    if not headline:
        return []

    sentiment = (dominant_sentiment or "neutral").lower()
    if "positive" in sentiment or "bullish" in sentiment:
        target_set = POSITIVE_SET
    elif "negative" in sentiment or "bearish" in sentiment:
        target_set = NEGATIVE_SET
    else:
        target_set = NEUTRAL_SET

    words = re.findall(r"\b[a-zA-Z0-9]+\b", headline)
    matched: List[str] = []
    for raw in words:
        w = raw.strip().lower()
        if w in target_set and w not in matched:
            matched.append(w)
            if len(matched) == 3:
                break
    return matched


def calculate_emotion_index(
    avg_pos: float,
    avg_neg: float,
    avg_neu: float,
    price_change_pct: Optional[float] = None,
) -> Dict[str, Any]:
    pos = safe_float(avg_pos, 0.33) or 0.33
    neg = safe_float(avg_neg, 0.33) or 0.33
    change = safe_float(price_change_pct, 0.0) or 0.0

    net_sentiment = pos - neg
    price_factor = min(max(change, -5.0), 5.0)

    score = 50.0 + (net_sentiment * 38.0) + (price_factor * 2.4)
    if math.isnan(score) or math.isinf(score):
        score = 50.0
    score = int(round(min(max(score, 5.0), 98.0)))

    if score >= 75 or net_sentiment >= 0.38:
        return {
            "label": "Euphoria",
            "emoji": "🚀",
            "color": "#10B981",
            "score": 92,
            "description": "Euphoric buying sentiment driven by stellar earnings, upgrades, or breakout news.",
        }
    if score >= 56 or net_sentiment >= 0.10:
        return {
            "label": "Optimistic",
            "emoji": "📈",
            "color": "#22C55E",
            "score": 72,
            "description": "Solid positive outlook with resilient investor confidence and favorable catalysts.",
        }
    if (-0.10 <= net_sentiment < 0.10) or (44 <= score <= 55):
        return {
            "label": "Stable",
            "emoji": "⚖️",
            "color": "#6366F1",
            "score": 50,
            "description": "Balanced sentiment with range-bound momentum and low volatility disruption.",
        }
    if score >= 25 or (-0.38 <= net_sentiment < -0.10):
        return {
            "label": "Fear",
            "emoji": "⚠️",
            "color": "#F59E0B",
            "score": 25,
            "description": "Elevated caution and defensive positioning following adverse news or macro headwinds.",
        }
    return {
        "label": "Panic",
        "emoji": "😱",
        "color": "#EF4444",
        "score": 8,
        "description": "Severe negative pressure and aggressive sell-off anxiety dominating headlines.",
    }


def detect_contradictory_signals(
    price_change_pct: Optional[float],
    dominant_sentiment: str,
    pos_ratio: float,
    neg_ratio: float,
    pos_count: int,
    neg_count: int,
) -> Dict[str, Any]:
    price_trend = "Neutral"
    change = safe_float(price_change_pct, None)
    if change is not None:
        if change >= 0.4:
            price_trend = "Bullish"
        elif change <= -0.4:
            price_trend = "Bearish"

    sentiment_trend = "Neutral"
    if dominant_sentiment == "positive" or pos_ratio > neg_ratio + 0.15:
        sentiment_trend = "Bullish"
    elif dominant_sentiment == "negative" or neg_ratio > pos_ratio + 0.15:
        sentiment_trend = "Bearish"

    has_contradiction = False
    signal_type = "Aligned"
    description = f"Price trend ({price_trend}) and news sentiment ({sentiment_trend}) are moving in sync."
    severity = "none"

    if price_trend == "Bullish" and sentiment_trend == "Bearish":
        has_contradiction = True
        signal_type = "Bearish Sentiment Divergence"
        description = (
            f"Price gained {change:+.2f}% despite negative news flow "
            f"({neg_count} bearish headlines). Possible short squeeze or lagging sentiment impact."
        )
        severity = "high"
    elif price_trend == "Bearish" and sentiment_trend == "Bullish":
        has_contradiction = True
        signal_type = "Bullish Sentiment Divergence"
        description = (
            f"Price dropped {change:+.2f}% despite favorable news "
            f"({pos_count} bullish headlines). May signal profit booking or institutional accumulation on dips."
        )
        severity = "high"
    elif pos_ratio >= 0.28 and neg_ratio >= 0.28:
        has_contradiction = True
        signal_type = "Polarized Sentiment Conflict"
        description = (
            f"Strong conflicting news flow: {pos_count} positive vs {neg_count} negative headlines. "
            "Market opinion is sharply divided, indicating high impending volatility."
        )
        severity = "medium"
    elif change is not None and abs(change) >= 2.0 and sentiment_trend == "Neutral":
        has_contradiction = True
        signal_type = "Unanchored Price Volatility"
        description = (
            f"Sharp price movement of {change:+.2f}% occurred without significant news catalyst. "
            "Likely triggered by macro flow, derivatives expiry, or institutional block deals."
        )
        severity = "medium"

    return {
        "has_contradiction": has_contradiction,
        "type": signal_type,
        "description": description,
        "price_trend": price_trend,
        "sentiment_trend": sentiment_trend,
        "severity": severity,
    }


def _scores_from_finbert(result: List[Dict[str, Any]]) -> Dict[str, float]:
    scores = {d["label"].lower(): round(d["score"], 4) for d in result}
    return {
        "positive": scores.get("positive", 0.0),
        "negative": scores.get("negative", 0.0),
        "neutral": scores.get("neutral", 0.0),
    }


def _dominant(scores: Dict[str, float]) -> str:
    return max(scores, key=scores.get)


def _normalize_distribution(avg_pos: float, avg_neg: float, avg_neu: float) -> Dict[str, float]:
    raws = [max(0.0, avg_pos), max(0.0, avg_neg), max(0.0, avg_neu)]
    total = sum(raws)
    if total <= 0:
        return {"positive": 33.4, "negative": 33.3, "neutral": 33.3}

    exact_tenths = [(v / total) * 1000.0 for v in raws]
    floored = [int(math.floor(v)) for v in exact_tenths]
    remainder = 1000 - sum(floored)

    order = sorted(range(3), key=lambda idx: exact_tenths[idx] - floored[idx], reverse=True)
    for i in range(remainder):
        floored[order[i % 3]] += 1

    return {
        "positive": round(floored[0] / 10.0, 1),
        "negative": round(floored[1] / 10.0, 1),
        "neutral": round(floored[2] / 10.0, 1),
    }


def run_analysis(ticker: str) -> Dict[str, Any]:
    clean_ticker = sanitize_ticker(ticker)
    cached = analysis_cache.get(clean_ticker)
    if cached is not None:
        return cached

    model = finbert_state.get("finbert")
    if model is None:
        raise HTTPException(status_code=503, detail="Sentiment model is still initializing.")

    start_time = time.time()
    stock = get_stock_data(clean_ticker)
    raw_headlines = fetch_news(stock["company_name"], clean_ticker)

    if not raw_headlines:
        raise HTTPException(
            status_code=404,
            detail=f"No news found for '{stock['company_name']}'.",
        )

    texts = [h["headline"] for h in raw_headlines]
    try:
        results = model(texts)
    except Exception:
        logger.exception("FinBERT inference failed for ticker=%s", clean_ticker)
        raise HTTPException(status_code=500, detail="Sentiment analysis failed. Please try again.")

    headlines: List[Dict[str, Any]] = []
    total_weight = 0.0
    weighted_pos = 0.0
    weighted_neg = 0.0
    weighted_neu = 0.0
    pos_count = 0
    neg_count = 0
    all_extracted_keywords: List[str] = []

    for h, result in zip(raw_headlines, results):
        scores = _scores_from_finbert(result)
        dom = _dominant(scores)
        credibility = get_source_credibility(h["source"])
        kws = extract_xai_keywords(h["headline"], dom)
        all_extracted_keywords.extend(kws)

        weighted_pos += scores["positive"] * credibility
        weighted_neg += scores["negative"] * credibility
        weighted_neu += scores["neutral"] * credibility
        total_weight += credibility

        if dom == "positive":
            pos_count += 1
        elif dom == "negative":
            neg_count += 1

        headlines.append(
            {
                **h,
                "sentiment": dom,
                **scores,
                "credibility_score": credibility,
                "xai_keywords": kws,
                "keywords": kws,
            }
        )

    norm_factor = total_weight if total_weight > 0 else 1.0
    avg_pos = round(weighted_pos / norm_factor, 4)
    avg_neg = round(weighted_neg / norm_factor, 4)
    avg_neu = round(weighted_neu / norm_factor, 4)

    dist = _normalize_distribution(avg_pos, avg_neg, avg_neu)
    score_map = {"positive": avg_pos, "negative": avg_neg, "neutral": avg_neu}
    dominant_sentiment = max(score_map, key=lambda k: score_map[k])

    emotion_index = calculate_emotion_index(avg_pos, avg_neg, avg_neu, stock["price_change_pct"])

    total_h = len(headlines) or 1
    contradictory_signals = detect_contradictory_signals(
        stock["price_change_pct"],
        dominant_sentiment,
        pos_count / total_h,
        neg_count / total_h,
        pos_count,
        neg_count,
    )

    kw_freq: Dict[str, int] = {}
    for kw in all_extracted_keywords:
        kw_freq[kw] = kw_freq.get(kw, 0) + 1
    top_overall_keywords = [
        kw for kw, _ in sorted(kw_freq.items(), key=lambda x: x[1], reverse=True)[:5]
    ]

    calc_sentiment = round(avg_pos - avg_neg, 4)
    save_sentiment_history(
        {
            "ticker": clean_ticker,
            "company_name": stock["company_name"],
            "current_price": stock["current_price"],
            "price_change_pct": stock["price_change_pct"],
            "dominant_sentiment": dominant_sentiment,
            "positive_score": avg_pos,
            "negative_score": avg_neg,
            "neutral_score": avg_neu,
            "emotion_label": emotion_index["label"],
            "emotion": emotion_index["label"],
            "emotion_score": emotion_index["score"],
            "sentiment_score": calc_sentiment,
            "weighted_score": calc_sentiment,
            "date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "headline_count": len(headlines),
        }
    )

    avg_credibility = round(
        sum(h.get("credibility_score", 0.55) for h in headlines) / max(len(headlines), 1),
        2,
    )

    result_payload = {
        "ticker": clean_ticker,
        "company_name": stock["company_name"],
        "current_price": stock["current_price"],
        "price_change_pct": stock["price_change_pct"],
        "price_history": stock["price_history"],
        "sentiment": dominant_sentiment,
        "dominant_sentiment": dominant_sentiment,
        "weighted_sentiment_score": calc_sentiment,
        "sentiment_score": calc_sentiment,
        "average_credibility_score": avg_credibility,
        "credibility_score": avg_credibility,
        "scores": score_map,
        "sentiment_distribution": dist,
        "emotion_index": emotion_index,
        "contradictory_signals": contradictory_signals,
        "top_keywords": top_overall_keywords,
        "headlines": headlines,
        "source_credibility_applied": True,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    analysis_cache.set(clean_ticker, result_payload)
    print(f"Analysis completed in {time.time() - start_time:.2f}s")
    return result_payload


def compare_two_stocks(ticker1: str, ticker2: str) -> Dict[str, Any]:
    t1 = sanitize_ticker(ticker1)
    t2 = sanitize_ticker(ticker2)

    if "." not in t1 and ":" not in t1:
        t1 = f"{t1}.NS"
    if "." not in t2 and ":" not in t2:
        t2 = f"{t2}.NS"

    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
        f1 = executor.submit(run_analysis, t1)
        f2 = executor.submit(run_analysis, t2)
        try:
            res1 = f1.result()
            res2 = f2.result()
        except HTTPException:
            raise
        except Exception:
            logger.exception("Stock comparison failed for %s vs %s", t1, t2)
            raise HTTPException(status_code=500, detail="Comparison analysis failed. Please try again.")

    score1 = res1.get("weighted_sentiment_score")
    if score1 is None:
        score1 = round(res1["scores"]["positive"] - res1["scores"]["negative"], 4)

    score2 = res2.get("weighted_sentiment_score")
    if score2 is None:
        score2 = round(res2["scores"]["positive"] - res2["scores"]["negative"], 4)

    sentiment_diff = round(abs(float(score1) - float(score2)), 2)

    if abs(float(score1) - float(score2)) < 0.0001:
        sentiment_winner = "tie"
    elif score1 > score2:
        sentiment_winner = res1["ticker"]
    else:
        sentiment_winner = res2["ticker"]

    p_change1 = safe_float(res1.get("price_change_pct"), 0.0) or 0.0
    p_change2 = safe_float(res2.get("price_change_pct"), 0.0) or 0.0

    if abs(p_change1 - p_change2) < 0.0001:
        price_winner = "tie"
    elif p_change1 > p_change2:
        price_winner = res1["ticker"]
    else:
        price_winner = res2["ticker"]

    if sentiment_winner == res1["ticker"]:
        verdict = f"{res1.get('company_name', t1)} has stronger market sentiment than {res2.get('company_name', t2)} today"
    elif sentiment_winner == res2["ticker"]:
        verdict = f"{res2.get('company_name', t2)} has stronger market sentiment than {res1.get('company_name', t1)} today"
    else:
        verdict = "Both stocks show similar market sentiment today"

    return {
        "ticker1": res1,
        "ticker2": res2,
        "comparison": {
            "sentiment_winner": sentiment_winner,
            "price_winner": price_winner,
            "sentiment_diff": sentiment_diff,
            "verdict": verdict,
        },
    }

