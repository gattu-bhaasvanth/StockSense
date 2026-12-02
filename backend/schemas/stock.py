import re
from typing import Optional

from fastapi import HTTPException, Query
from pydantic import BaseModel, Field, ValidationError, field_validator

TICKER_REGEX = r"^[A-Z0-9.-]{1,15}$"
_TICKER_PATTERN = re.compile(TICKER_REGEX)


def _normalize_ticker(value: object) -> str:
    if not isinstance(value, str):
        raise ValueError("Ticker must be a string")
    cleaned = value.strip().upper()
    if not cleaned:
        raise ValueError("Ticker is required")
    return cleaned


class TickerParam(BaseModel):
    """Strict Pydantic validator for a single stock ticker symbol."""

    ticker: str = Field(..., min_length=1, max_length=15, pattern=TICKER_REGEX)

    @field_validator("ticker", mode="before")
    @classmethod
    def normalize(cls, v: object) -> str:
        return _normalize_ticker(v)


class CompareParams(BaseModel):
    """Strict Pydantic validator for two-ticker stock comparison."""

    ticker1: str = Field(..., min_length=1, max_length=15, pattern=TICKER_REGEX)
    ticker2: str = Field(..., min_length=1, max_length=15, pattern=TICKER_REGEX)

    @field_validator("ticker1", "ticker2", mode="before")
    @classmethod
    def normalize(cls, v: object) -> str:
        return _normalize_ticker(v)


class HistoryParams(BaseModel):
    """Strict Pydantic validator for history query filters."""

    ticker: Optional[str] = Field(default=None, min_length=1, max_length=15, pattern=TICKER_REGEX)
    days: Optional[int] = Field(default=None, ge=1, le=365)
    limit: Optional[int] = Field(default=None, ge=1, le=200)

    @field_validator("ticker", mode="before")
    @classmethod
    def normalize_optional(cls, v: object) -> Optional[str]:
        if v is None:
            return None
        if not isinstance(v, str):
            raise ValueError("Ticker must be a string")
        cleaned = v.strip().upper()
        return cleaned or None


class SearchParams(BaseModel):
    """Strict Pydantic validator for stock search queries."""

    q: str = Field(default="", max_length=60)

    @field_validator("q", mode="before")
    @classmethod
    def clean_query(cls, v: object) -> str:
        if v is None:
            return ""
        if not isinstance(v, str):
            raise ValueError("Search query must be a string")
        return re.sub(r"[^\w\s.\-&]", "", v.strip())


def sanitize_ticker(ticker: str) -> str:
    """Validate and normalize a ticker against ^[A-Z0-9.-]{1,15}$."""
    try:
        return TickerParam(ticker=ticker).ticker
    except ValidationError:
        raise HTTPException(
            status_code=422,
            detail="Invalid ticker format. Expected 1-15 characters matching ^[A-Z0-9.-]{1,15}$.",
        )


def _format_validation_error(err: ValidationError) -> str:
    first = err.errors()[0] if err.errors() else {}
    loc = ".".join(str(x) for x in first.get("loc", []))
    msg = first.get("msg", "Invalid parameter")
    return f"{loc}: {msg}" if loc else msg


def validate_ticker_query(
    ticker: str = Query(..., description="NSE/BSE ticker e.g. RELIANCE.NS"),
) -> TickerParam:
    try:
        return TickerParam(ticker=ticker)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=_format_validation_error(exc))


def validate_compare_query(
    ticker1: str = Query(..., description="First NSE/BSE ticker e.g. TCS.NS"),
    ticker2: str = Query(..., description="Second NSE/BSE ticker e.g. INFY.NS"),
) -> CompareParams:
    try:
        return CompareParams(ticker1=ticker1, ticker2=ticker2)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=_format_validation_error(exc))


def validate_history_query(
    ticker: Optional[str] = Query(None, description="Filter history by ticker"),
    days: Optional[int] = Query(None, ge=1, le=365, description="Filter history by past days"),
    limit: Optional[int] = Query(None, ge=1, le=200, description="Max history records to return"),
) -> HistoryParams:
    try:
        return HistoryParams(ticker=ticker, days=days, limit=limit)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=_format_validation_error(exc))


def validate_search_query(
    q: str = Query("", max_length=60, description="Search term for ticker or company name"),
) -> SearchParams:
    try:
        return SearchParams(q=q)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=_format_validation_error(exc))

