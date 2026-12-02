from datetime import datetime, timezone

from fastapi import APIRouter

from services.sentiment_service import finbert_state

router = APIRouter(tags=["health"])


@router.get("/health")
def health():
    return {
        "status": "ok",
        "app": "StockSense",
        "model_loaded": finbert_state.get("model_loaded", False),
        "model": "ProsusAI/finbert",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

