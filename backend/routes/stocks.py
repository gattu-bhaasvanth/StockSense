from fastapi import APIRouter, Depends, Request

from schemas.stock import (
    CompareParams,
    HistoryParams,
    SearchParams,
    TickerParam,
    validate_compare_query,
    validate_history_query,
    validate_search_query,
    validate_ticker_query,
)
from services.database import get_sentiment_history
from services.market_data import search_stocks
from services.rate_limit import check_rate_limit
from services.sentiment_service import compare_two_stocks, run_analysis

router = APIRouter(tags=["stocks"])


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "127.0.0.1"


@router.get("/analyze")
async def analyze(
    request: Request,
    params: TickerParam = Depends(validate_ticker_query),
):
    check_rate_limit(_client_ip(request))
    return run_analysis(params.ticker)


@router.get("/compare")
async def compare_stocks(
    request: Request,
    params: CompareParams = Depends(validate_compare_query),
):
    """Compare two stocks side-by-side using parallel sentiment and price analysis."""
    check_rate_limit(_client_ip(request))
    return compare_two_stocks(params.ticker1, params.ticker2)


@router.get("/search")
def search_stocks_endpoint(
    request: Request,
    params: SearchParams = Depends(validate_search_query),
):
    check_rate_limit(_client_ip(request))
    return search_stocks(query=params.q, limit=8)


@router.get("/history")
def get_history(
    request: Request,
    params: HistoryParams = Depends(validate_history_query),
):
    """Retrieve historical sentiment analysis runs from SQLite."""
    check_rate_limit(_client_ip(request))
    return get_sentiment_history(
        ticker=params.ticker,
        days=params.days,
        limit=params.limit,
    )

