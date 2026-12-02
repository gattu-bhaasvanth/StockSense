import logging
import os
from contextlib import asynccontextmanager
from typing import List

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from transformers import pipeline

# Load .env before importing service modules that read env vars
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

from routes.health import router as health_router  # noqa: E402
from routes.sectors import router as sectors_router  # noqa: E402
from routes.stocks import router as stocks_router  # noqa: E402
from services.database import init_db  # noqa: E402
from services.sentiment_service import finbert_state  # noqa: E402

logger = logging.getLogger("stocksense")

if not os.getenv("NEWS_API_KEY"):
    logger.warning("NEWS_API_KEY is not set in backend/.env")


def _parse_cors_origins() -> List[str]:
    raw = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000")
    origins = [
        origin.strip().rstrip("/")
        for origin in raw.split(",")
        if origin.strip() and origin.strip() != "*"
    ]
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    finbert_state["finbert"] = pipeline(
        "text-classification",
        model="ProsusAI/finbert",
        top_k=None,
        truncation=True,
        max_length=512,
    )
    finbert_state["model_loaded"] = True
    yield
    finbert_state.clear()


app = FastAPI(title="StockSense", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_parse_cors_origins(),
    allow_credentials=True,
    allow_methods=["GET"],
    allow_headers=["Content-Type"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.exception_handler(StarletteHTTPException)
async def starlette_http_exception_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s", request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Analysis failed. Please try again."},
    )


app.include_router(health_router)
app.include_router(stocks_router)
app.include_router(sectors_router)
