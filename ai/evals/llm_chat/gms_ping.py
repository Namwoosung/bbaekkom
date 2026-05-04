import asyncio
import sys
import time
from pathlib import Path

from openai import AsyncOpenAI

# app 패키지를 import하기 위해 ai 루트를 sys.path에 추가한다.
AI_ROOT = Path(__file__).resolve().parents[2]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.core.config import settings


async def main() -> None:
    """
    GMS에 "안녕" 한 번만 보내고 응답 시간과 응답 내용을 확인한다.
    """
    if not settings.gms_key:
        raise RuntimeError("GMS_KEY가 비어 있습니다. .env에 GMS_KEY를 설정하세요.")

    client = AsyncOpenAI(
        api_key=settings.gms_key,
        base_url=settings.gms_base_url,
    )

    started_at = time.perf_counter()

    response = await client.chat.completions.create(
        model=settings.gms_model,
        messages=[
            {"role": "user", "content": "안녕"}
        ],
        max_completion_tokens=200,
    )

    elapsed_ms = int((time.perf_counter() - started_at) * 1000)
    content = response.choices[0].message.content

    print(f"model: {settings.gms_model}")
    print(f"elapsed_ms: {elapsed_ms}")
    print(f"prompt_tokens: {response.usage.prompt_tokens}")
    print(f"completion_tokens: {response.usage.completion_tokens}")
    print(f"response: {content}")


if __name__ == "__main__":
    asyncio.run(main())
