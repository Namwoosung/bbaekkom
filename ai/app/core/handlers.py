import logging
from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from app.core.exceptions import BaseAppException
from app.core.response import create_error_response

logger = logging.getLogger(__name__)

async def app_exception_handler(request: Request, exc: BaseAppException) -> JSONResponse:
    """
    BaseAppException 및 하위 커스텀 예외 핸들러
    """
    return create_error_response(
        status_code=exc.status_code,
        error_code=exc.error_code,
        message=exc.message,
        details=exc.data
    )

async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """
    Pydantic 데이터 검증 에러 핸들러
    """
    return create_error_response(
        status_code=422,
        error_code="REQUEST_VALIDATION_ERROR",
        message="요청 데이터 검증에 실패했습니다.",
        details={"errors": exc.errors()}
    )

async def general_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """
    처리되지 않은 모든 일반 예외 핸들러
    """
    logger.exception(f"Unhandled exception occurred: {str(exc)}")
    return create_error_response(
        status_code=500,
        error_code="INTERNAL_SERVER_ERROR",
        message="서버 내부 에러가 발생했습니다. 잠시 후 다시 시도해주세요."
    )
