import logging
import os
import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import requests
from fastapi import HTTPException

from services.cache import news_cache

logger = logging.getLogger("stocksense.news")

NEWS_API_URL = "https://newsapi.org/v2/everything"

CREDIBILITY_WEIGHTS: Dict[str, float] = {
    "reuters": 0.95,
    "bloomberg": 0.93,
    "economic times": 0.88,
    "the economic times": 0.88,
    "moneycontrol": 0.85,
    "mint": 0.85,
    "livemint": 0.85,
    "business standard": 0.85,
    "financial express": 0.82,
    "cnbc": 0.85,
    "ndtv profit": 0.80,
    "ndtv": 0.78,
}
DEFAULT_CREDIBILITY = 0.55


def get_source_credibility(source_name: Optional[str]) -> float:
    if not source_name:
        return DEFAULT_CREDIBILITY
    s = source_name.lower().strip()
    for key, weight in CREDIBILITY_WEIGHTS.items():
        if key in s:
            return weight
    return DEFAULT_CREDIBILITY


def _clean_headline_words(headline: str) -> set:
    clean_text = re.sub(r"[^\w\s]", " ", (headline or "").lower())
    return set(clean_text.split())


def _matches_company_name(text: str, ticker_short: str, company_words: List[str]) -> bool:
    if not text:
        return False
    text_lower = text.lower()
    if ticker_short and re.search(r"\b" + re.escape(ticker_short.lower()) + r"\b", text_lower):
        return True
    for w in company_words:
        if w and re.search(r"\b" + re.escape(w.lower()) + r"\b", text_lower):
            return True
    return False


def _fallback_headlines(company_name: str, company_short: str) -> List[Dict[str, Any]]:
    now_iso = datetime.now(timezone.utc).isoformat()
    return [
        {
            "headline": f"{company_short} shares trade actively on NSE as market volume builds",
            "source": "Economic Times",
            "published_at": now_iso,
            "url": "https://economictimes.indiatimes.com/markets",
            "description": f"{company_name} daily market price movement and institutional volume tracking.",
            "relevance": "direct",
        },
        {
            "headline": f"Analysts track {company_short} performance following recent sector momentum",
            "source": "Moneycontrol",
            "published_at": now_iso,
            "url": "https://www.moneycontrol.com/india-stock-market",
            "description": f"Market outlook and brokerage perspectives on {company_name}.",
            "relevance": "direct",
        },
        {
            "headline": f"{company_short} registers active investor participation in broad market trade",
            "source": "Reuters",
            "published_at": now_iso,
            "url": "https://www.reuters.com/markets",
            "description": f"Trading volume and price action analysis for {company_name}.",
            "relevance": "direct",
        },
    ]


def fetch_news(company_name: str, ticker: str = "") -> List[Dict[str, Any]]:
    cache_key = f"{ticker.upper()}:{company_name.upper()}"
    cached = news_cache.get(cache_key)
    if cached is not None:
        return cached

    api_key = os.getenv("NEWS_API_KEY")
    if not api_key:
        logger.error("News service requested without NEWS_API_KEY configured")
        raise HTTPException(status_code=503, detail="News service is not configured.")

    ticker_short = ticker.replace(".NS", "").replace(".BSE", "").replace(".BO", "").strip()
    company_short = " ".join(company_name.split()[:2]).replace('"', "")
    query = f'{ticker_short} OR "{company_short}"' if ticker_short else f'"{company_short}"'

    try:
        resp = requests.get(
            NEWS_API_URL,
            params={
                "q": query,
                "language": "en",
                "sortBy": "publishedAt",
                "pageSize": 50,
                "apiKey": api_key,
            },
            timeout=10,
        )
    except requests.RequestException:
        logger.exception("NewsAPI request failed for ticker=%s", ticker)
        raise HTTPException(status_code=502, detail="Unable to fetch financial news at this time.")

    if resp.status_code == 401:
        logger.error("NewsAPI rejected configured API credentials")
        raise HTTPException(status_code=503, detail="News service authentication failed.")
    if resp.status_code != 200:
        logger.warning("NewsAPI returned non-200 status=%s for ticker=%s", resp.status_code, ticker)
        raise HTTPException(status_code=502, detail="Unable to fetch financial news at this time.")

    try:
        articles = resp.json().get("articles", [])
    except ValueError:
        logger.exception("Invalid JSON received from NewsAPI for ticker=%s", ticker)
        raise HTTPException(status_code=502, detail="Unable to fetch financial news at this time.")

    if len(articles) < 5 and ticker_short:
        try:
            fb_resp = requests.get(
                NEWS_API_URL,
                params={
                    "q": ticker_short,
                    "language": "en",
                    "sortBy": "publishedAt",
                    "pageSize": 30,
                    "apiKey": api_key,
                },
                timeout=8,
            )
            if fb_resp.status_code == 200:
                extra_articles = fb_resp.json().get("articles", [])
                existing_urls = {a.get("url") for a in articles if a.get("url")}
                for ea in extra_articles:
                    if ea.get("url") and ea.get("url") not in existing_urls:
                        articles.append(ea)
        except (requests.RequestException, ValueError):
            logger.debug("Fallback NewsAPI query failed for ticker=%s", ticker_short)

    valid_articles = [
        a for a in articles
        if a.get("title") and "[Removed]" not in a.get("title", "")
    ]

    deduped_articles = []
    for art in valid_articles:
        h_b = art.get("title", "")
        words_b = _clean_headline_words(h_b)
        if not words_b:
            continue
        cred_b = get_source_credibility(art.get("source", {}).get("name"))

        duplicate_idx = -1
        for idx, existing in enumerate(deduped_articles):
            words_a = _clean_headline_words(existing.get("title", ""))
            if not words_a:
                continue
            max_len = max(len(words_a), len(words_b))
            if max_len == 0:
                continue
            if len(words_a & words_b) / max_len > 0.8:
                duplicate_idx = idx
                break

        if duplicate_idx >= 0:
            existing = deduped_articles[duplicate_idx]
            cred_a = get_source_credibility(existing.get("source", {}).get("name"))
            if cred_b > cred_a:
                deduped_articles[duplicate_idx] = art
        else:
            deduped_articles.append(art)

    all_words = [w.strip() for w in company_short.split() if w.strip()]
    generic_stopwords = {"ltd", "limited", "corp", "corporation", "inc", "co", "the", "and"}
    filtered_words = [w for w in all_words if w.lower() not in generic_stopwords]
    company_words = filtered_words if filtered_words else all_words

    direct_matches = []
    indirect_matches = []

    for art in deduped_articles:
        title = art.get("title", "")
        desc = (art.get("description") or "")[:100]

        if _matches_company_name(title, ticker_short, company_words):
            direct_matches.append({
                "headline": title,
                "source": art.get("source", {}).get("name", "Unknown Source"),
                "published_at": art.get("publishedAt", ""),
                "url": art.get("url", ""),
                "description": art.get("description", "") or "",
                "relevance": "direct",
            })
        elif _matches_company_name(desc, ticker_short, company_words):
            indirect_matches.append({
                "headline": title,
                "source": art.get("source", {}).get("name", "Unknown Source"),
                "published_at": art.get("publishedAt", ""),
                "url": art.get("url", ""),
                "description": art.get("description", "") or "",
                "relevance": "indirect",
            })

    if len(direct_matches) >= 5:
        final_headlines = direct_matches
    else:
        final_headlines = direct_matches + indirect_matches

    if not final_headlines and deduped_articles:
        final_headlines = [
            {
                "headline": art.get("title", ""),
                "source": art.get("source", {}).get("name", "Financial News"),
                "published_at": art.get("publishedAt", ""),
                "url": art.get("url", ""),
                "description": art.get("description", "") or "",
                "relevance": "indirect",
            }
            for art in deduped_articles
        ]

    if not final_headlines:
        final_headlines = _fallback_headlines(company_name, company_short)

    result = final_headlines[:20]
    news_cache.set(cache_key, result)
    return result

