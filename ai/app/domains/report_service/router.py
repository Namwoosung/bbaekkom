from fastapi import APIRouter

from app.domains.report_service.schemas import ReportRequest, ReportResponse
from app.domains.report_service.service import generate_parenting_report

router = APIRouter()


@router.post("/generate", response_model=ReportResponse)
async def generate_report(request: ReportRequest):
    return await generate_parenting_report(request)
