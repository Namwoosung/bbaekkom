# AI Server 예외 처리 규칙 (Exception Handling Rules)

이 문서는 모든 AI 개발자가 공통으로 사용해야 하는 예외 처리 구조와 규칙을 정의합니다. 각 도메인 개발자는 본 가이드를 따라 필요한 예외를 직접 생성하고 적용해야 합니다.

## 1. 기본 원칙
1. **중앙 집중식 관리**: 모든 커스텀 예외 클래스는 반드시 `app/core/exceptions.py` 파일 내에 정의합니다.
2. **상속 구조**: 모든 커스텀 예외는 `BaseAppException`을 상속받아야 합니다.
3. **예외 던지기(Raise)**: 비즈니스 로직(Service Layer)에서 문제가 발생하면 직접 `JSONResponse`를 반환하지 않고, 적절한 커스텀 예외를 `raise` 합니다.
4. **자동 응답 처리**: `raise`된 예외는 `app/main.py`에 등록된 전역 핸들러가 가로채어 공통된 JSON 포맷으로 변환하여 클라이언트에게 반환합니다.

## 2. 파일 구조 및 역할
- **`app/core/exceptions.py`**: **[개발자 수정 필요]** 모든 커스텀 예외 클래스를 정의하는 곳입니다. 새로운 에러 타입이 필요하면 이곳에 클래스를 추가합니다.
- **`app/core/handlers.py`**: 예외를 응답으로 변환하는 로직이 들어있습니다. (일반적으로 수정할 필요 없음)
- **`app/core/response.py`**: 표준 에러 응답 포맷을 생성합니다. (수정 불필요)
- **`app/domains/*/service.py`**: **[개발자 작업 위치]** 비즈니스 로직에서 `try-except` 블록을 사용하여 `exceptions.py`에 정의된 예외를 던집니다.

## 3. 커스텀 예외 추가 방법 (Step-by-Step)

개발 중 새로운 종류의 에러 처리가 필요하다면 다음 순서로 작업합니다.

### Step 1: `app/core/exceptions.py`에 클래스 추가
`BaseAppException`을 상속받아 새로운 클래스를 생성합니다.

```python
# app/core/exceptions.py

class MyDomainException(BaseAppException):
    """
    특정 도메인 또는 상황에 특화된 에러 설명
    """
    def __init__(self, message: str, data: Optional[dict[str, Any]] = None):
        super().__init__(
            message=message,
            status_code=502,            # HTTP 상태 코드 (예: 400, 404, 502 등)
            error_code="MY_DOMAIN_ERROR", # 클라이언트가 식별할 고유 에러 코드
            data=data                   # 디버깅에 필요한 추가 정보 (선택 사항)
        )
```

### Step 2: 서비스 로직에서 예외 사용
작성한 예외를 임포트하여 `raise` 합니다.

```python
# app/domains/my_domain/service.py
from app.core.exceptions import MyDomainException

async def process_data(data):
    try:
        # 비즈니스 로직 수행
        result = await some_external_process(data)
    except Exception as e:
        # 에러 발생 시 로그를 남기고 커스텀 예외 던지기
        logger.exception(f"Domain processing error: {str(e)}")
        raise MyDomainException(
            message="데이터 처리 중 오류가 발생했습니다.",
            data={"internal_error": str(e)}
        )
```

## 4. 공통 에러 응답 포맷
모든 예외는 전역 핸들러에 의해 아래와 같은 일관된 형태로 출력됩니다.

```json
{
    "success": false,
    "error": {
        "code": "MY_DOMAIN_ERROR",
        "message": "데이터 처리 중 오류가 발생했습니다.",
        "details": {
            "internal_error": "..."
        }
    }
}
```

## 5. 작업 시 준수 사항
- **에러 코드 명명 규칙**: 대문자와 언더바(`_`)를 조합하여 명확하게 작성합니다. (예: `STT_PROCESS_FAILURE`, `INVALID_IMAGE_FORMAT`)
- **상태 코드 선택**: 
    - 사용자의 잘못된 요청: `400` 계열
    - 권한 없음: `401`
    - 찾을 수 없음: `404`
    - 외부 AI 서비스(OpenAI 등) 호출 실패: `502` (Bad Gateway)
- **보안 주의**: 사용자에게 노출되는 `message`에는 시스템의 민감한 정보(DB 쿼리, 내부 경로 등)를 직접 포함하지 마세요. 상세 정보는 `data` 필드나 서버 로그를 활용하세요.
