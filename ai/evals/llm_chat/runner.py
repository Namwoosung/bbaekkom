import json
import sys
import time
from pathlib import Path
from typing import Any, Dict

from fastapi.testclient import TestClient

# app 패키지와 evals 패키지를 import할 수 있도록 ai 루트를 sys.path에 추가한다.
AI_ROOT = Path(__file__).resolve().parents[2]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from evals.llm_chat.fixtures import build_chat_request
from evals.llm_chat.deterministic_metrics import run_deterministic_checks


CASES_PATH = Path(__file__).resolve().parent / "cases" / "basic_cases.json"
REPORTS_DIR = Path(__file__).resolve().parent / "reports"
REPORTS_DIR.mkdir(exist_ok=True)


def validate_gms_key() -> None:
    """
    GMS 호출에 필요한 키가 로딩되어 있는지 runner 시작 시점에 확인한다.
    """
    from app.core.config import PROJECT_ROOT, AI_ROOT, settings

    if settings.gms_key:
        return

    raise RuntimeError(
        "GMS_KEY가 비어 있습니다. "
        f"{PROJECT_ROOT / '.env'} 또는 {AI_ROOT / '.env'}에 GMS_KEY를 설정한 뒤 다시 실행하세요."
    )


def call_chat_api(client: TestClient, request_body: Dict[str, Any]) -> Dict[str, Any]:
    """
    FastAPI llm_chat 엔드포인트를 호출하고 JSON 응답을 반환한다.
    """
    response = client.post("/api/v1/chat/talk", json=request_body)
    if response.status_code >= 400:
        raise RuntimeError(response.text)

    return response.json()


def run() -> None:
    """
    basic_cases.json의 모든 케이스를 API로 실행하고 raw_results.json에 저장한다.
    """
    validate_gms_key()

    with CASES_PATH.open("r", encoding="utf-8") as f:
        cases = json.load(f)

    from app.main import app

    client = TestClient(app)
    raw_results = []
    deterministic_results = []

    print(f"Loaded cases: {len(cases)}")

    for index, case in enumerate(cases):
        request_body = build_chat_request(case)
        case_id = f"case-{index + 1}"
        started_at = time.perf_counter()

        try:
            response = call_chat_api(client, request_body)
            elapsed_ms = int((time.perf_counter() - started_at) * 1000)
            deterministic_result = run_deterministic_checks(
                response=response,
                measured_latency_ms=elapsed_ms,
            )

            raw_results.append({
                "case_id": case_id,
                "request": request_body,
                "response": response,
                "measured_latency_ms": elapsed_ms,
                "success": True,
            })

            deterministic_results.append({
                "case_id": case_id,
                "success": True,
                "deterministic": deterministic_result,
            })

            print(f"[PASS] {case_id} ({elapsed_ms}ms)")

        except Exception as e:
            elapsed_ms = int((time.perf_counter() - started_at) * 1000)

            raw_results.append({
                "case_id": case_id,
                "request": request_body,
                "error": str(e),
                "measured_latency_ms": elapsed_ms,
                "success": False,
            })

            deterministic_results.append({
                "case_id": case_id,
                "success": False,
                "error": str(e),
            })

            print(f"[FAIL] {case_id} - {e}")

    output_path = REPORTS_DIR / "raw_results.json"
    deterministic_output_path = REPORTS_DIR / "deterministic_results.json"

    with output_path.open("w", encoding="utf-8") as f:
        json.dump(raw_results, f, ensure_ascii=False, indent=2)

    print(f"Saved raw results to: {output_path}")

    with deterministic_output_path.open("w", encoding="utf-8") as f:
        json.dump(deterministic_results, f, ensure_ascii=False, indent=2)

    print(f"Saved deterministic results to: {deterministic_output_path}")


if __name__ == "__main__":
    run()
