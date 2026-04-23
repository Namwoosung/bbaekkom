# FastAPI 아키텍처 가이드
본 문서는 사물과의 상호작용 및 AI 기능 처리를 전담하는 FastAPI 기반 AI 마이크로서비스의 디렉토리 구조와 각 계층의 역할을 정의합니다.  

※ 메인 비즈니스 로직 및 DB 연동(대화 기록 저장 등)은 메인 서버(Spring Boot)가 담당하며, 본 AI 서버는 LLM 대화 생성 및 무거운 AI 연산에 집중하기 위해 불필요한 레이어를 제거한 직관적인 아키텍처를 채택했습니다.

## 전체 디렉토리 구조
```
ai/
├── Dockerfile             # 파이썬 패키지 의존성 관리
├── Requirements/          # 도커 빌드 설정
└── app/                   # 메인 애플리케이션 폴더
    ├── __init__.py
    ├── main.py            # FastAPI 애플리케이션 진입점 및 라우터 조립
    ├── core/              # 전역 환경 설정 및 공통 유틸리티
    │   ├── __init__.py
    │   └── config.py      # 환경변수(.env) 매핑 객체
    └── domains/           # 기능별 작업 공간
        ├── __init__.py
        ├── vision_detector/    # Object Detection
        │   ├── __init__.py
        │   ├── router.py       # 엔드포인트 정의
        │   ├── service.py      # AI 연산 및 비즈니스 로직
        │   └── schemas.py      # 입출력 데이터 DTO 검증
        ├── vision_generator/   # 캐릭터 생성
        │   ├── __init__.py
        │   ├── router.py
        │   ├── service.py
        │   └── schemas.py
        ├── stt/                # 사용자 음성 -> 텍스트 변환
        │   ├── __init__.py
        │   ├── router.py
        │   ├── service.py
        │   └── schemas.py
        ├── llm_chat/           # 사용자 발화 대응 응답 생성
        │   ├── __init__.py
        │   ├── router.py
        │   ├── service.py
        │   └── schemas.py
        ├── tts/                # 응답 텍스트 -> 음성 변환
        │   ├── __init__.py
        │   ├── router.py
        │   ├── service.py
        │   └── schemas.py
        └── report_service/     # 주간 보고서 생성
            ├── __init__.py
            ├── router.py
            ├── service.py
            └── schemas.py
```

참고: `app/`을 포함해 내부의 모든 하위 폴더에는 파이썬 패키지 인식을 위한 빈 파일인 __init__.py가 포함되어야 합니다.

## 계층별 역할 및 소스 코드 예시
### 1. `core/` 환경 설정
* **역할**: .env 파일에 있는 중요한 API 키(Google, OpenAI)나 전역 설정값을 파이썬 환경에서 안전하게 객체로 불러와 관리합니다.  

* **파일 예시**

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # .env 파일에 GEMINI_API_KEY=키값 형태로 저장되어 있어야 합니다.
    gemini_api_key: str = "default-key-for-local-test"

    class Config:
        env_file = ".env"

# 앱 전역에서 사용할 수 있도록 인스턴스화
settings = Settings()
```  
이후 기능별 폴더 내에서 `from app.core.config import settings`로 환경 변수를 사용할 수 있습니다.  

* **파일 예시**
```python
from openai import AsyncOpenAI
from app.core.config import settings  # 설정 파일 불러오기
import asyncio

# settings 객체에서 키와 베이스 URL을 자동으로 가져와 클라이언트를 생성합니다.
client = AsyncOpenAI(
    api_key=settings.openai_api_key,
    base_url=settings.gms_base_url
)
```

### 2. `schemas.py`
* **역할**: 클라이언트(또는 메인 서버)와 주고받는 JSON 데이터의 형태와 제약 조건을 정의합니다.

* **파일 예시**  
```python
from pydantic import BaseModel

# 들어오는 데이터 (요청 DTO)
class ChatRequest(BaseModel):
    user_id: str
    object_name: str  
    message: str      

# 나가는 데이터 (응답 DTO)
class ChatResponse(BaseModel):
    reply: str        
    emotion: str      
```  

### 3. `service.py` 
* **역할**: AI API 연동, 데이터 전처리, 핵심 알고리즘을 실행합니다. 

* **파일 예시**  
```python
from app.core.config import settings
import google.generativeai as genai

# API 키 연동 - `core/`의 객체 사용
genai.configure(api_key=settings.gemini_api_key)

def generate_object_reply(object_name: str, user_message: str) -> dict:
    """
    사물의 페르소나를 부여하고 사용자의 메시지에 대한 AI 답변을 생성합니다.
    """
    system_prompt = f"너는 친절하고 다정한 {object_name}이야. 아이의 눈높이에 맞춰 대답해줘."
    
    # 실제 연동 시 이곳에 LLM 호출 로직 작성
    
    # 테스트용 Mock 데이터 반환
    simulated_reply = f"안녕! 나는 {object_name}이야. '{user_message}'라고 말했구나!"
    
    return {
        "reply": simulated_reply,
        "emotion": "happy"
    }
```  

### 4. `router.py`
* **역할**: 외부 호출 HTTP 요청을 받아들이는 URL 라우터들을 모아둡니다. `schema`로 데이터 검증 후 `services`의 함수를 호출합니다.

* **파일 예시**  
```python
from fastapi import APIRouter
from app.schemas.chat_schemas import ChatRequest, ChatResponse
from app.services import llm_service

router = APIRouter()

@router.post("/talk", response_model=ChatResponse)
def talk_with_object(request: ChatRequest):
    # 1. Service 계층으로 데이터 전달
    result = llm_service.generate_object_reply(
        object_name=request.object_name,
        user_message=request.message
    )
    
    # 2. Schema 형태에 맞춰 응답 반환
    return ChatResponse(
        reply=result["reply"],
        emotion=result["emotion"]
    )
```  

### 5. `main.py` 애플리케이션 진입점
* **역할**: FastAPI 객체를 생성하고 URL Prefix를 부여해, 개발 완료된 라우터를 하나로 연결하여 웹 서버를 구동합니다.

* **파일 예시**  
```python
from fastapi import FastAPI
from app.routers import chat

# FastAPI 인스턴스 생성
app = FastAPI(
    title="Bbaekkom AI Server",
    description="사물과의 대화를 제공하는 AI API 서버",
    version="1.0.0"
)

# 라우터 등록
app.include_router(chat.router, prefix="/api/v1/chat", tags=["Chat"])

# 헬스체크 엔드포인트
@app.get("/")
def health_check():
    return {"status": "ok"}
```