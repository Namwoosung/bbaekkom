from typing import Any, Optional
from fastapi.responses import JSONResponse

def create_error_response(
    status_code: int,
    error_code: str,
    message: str,
    details: Optional[dict[str, Any]] = None
) -> JSONResponse:
    """
    공통 에러 응답 포맷을 생성하는 함수
    """
    return JSONResponse(
        status_code=status_code,
        content={
            "success": False,
            "error": {
                "code": error_code,
                "message": message,
                "details": details or {}
            }
        }
    )
