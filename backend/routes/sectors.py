from fastapi import APIRouter, Request

from services.rate_limit import check_rate_limit
from services.sector_service import get_sector_analysis_payload

router = APIRouter(tags=["sectors"])


@router.get("/sector-analysis")
def get_sector_analysis(request: Request):
    """Return sentiment intelligence and market emotion across 6 Indian sectors."""
    client_ip = request.client.host if request.client else "127.0.0.1"
    check_rate_limit(client_ip)
    return get_sector_analysis_payload()

