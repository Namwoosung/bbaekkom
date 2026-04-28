import csv
import json
import sys
import time
from pathlib import Path
from typing import Any, Dict, List

from deepeval.test_case import LLMTestCase
from fastapi.testclient import TestClient

# app 패키지와 evals 패키지를 import할 수 있도록 ai 루트를 sys.path에 추가한다.
AI_ROOT = Path(__file__).resolve().parents[2]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from evals.report_service.deepeval_metrics import build_geval_metrics
from evals.report_service.deterministic_metrics import run_deterministic_checks


CASES_PATH = Path(__file__).resolve().parent / "cases" / "basic_cases.json"
REPORTS_DIR = Path(__file__).resolve().parent / "reports"
REPORTS_DIR.mkdir(exist_ok=True)


def validate_gms_key() -> None:
    from app.core.config import settings

    if settings.gms_key:
        return

    raise RuntimeError(
        "GMS_KEY가 비어 있습니다. .env에 GMS_KEY를 설정한 뒤 다시 실행하세요."
    )


def call_report_api(client: TestClient, request_body: Dict[str, Any]) -> Dict[str, Any]:
    response = client.post("/api/v1/report/generate", json=request_body)
    if response.status_code >= 400:
        raise RuntimeError(response.text)
    return response.json()


def build_context(case: Dict[str, Any], response: Dict[str, Any]) -> List[str]:
    """
    request/response 정보를 G-Eval context 문자열로 만든다.
    """
    req = case["request"]
    sessions = req.get("chat_history", [])

    session_summaries = []
    for i, s in enumerate(sessions, start=1):
        msgs = s.get("messages", [])
        user_msgs = [m["content"] for m in msgs if m["sender_type"] == "USER"]
        session_summaries.append(
            f"세션{i}: 아이 발화 {len(user_msgs)}개 — {'; '.join(user_msgs[:3])}"
        )

    guides = response.get("parenting_recommendation", {}).get("parenting_guides", [])
    guide_summary = " | ".join(
        f"[{g['category']}] {g['content'][:80]}" for g in guides
    )

    return [
        f"child_profile: name={req['name']}, birth_date={req['birth_date']}, development_level={req['development_level']}",
        f"total_sessions: {len(sessions)}",
        f"session_summaries: {'; '.join(session_summaries)}",
        f"guides_generated: {guide_summary}",
    ]


def build_test_case(case: Dict[str, Any], response: Dict[str, Any]) -> LLMTestCase:
    req = case["request"]
    parenting = response.get("parenting_recommendation", {})

    input_text = (
        f"{req['name']} ({req['birth_date']}, 발달단계 {req['development_level']}) — "
        f"일주일 {len(req.get('chat_history', []))}개 세션"
    )
    actual_output = "\n\n".join([
        *(f"[{g['category']}] {g['content']}" for g in parenting.get("parenting_guides", [])),
        f"[요약] {parenting.get('parenting_recommendation_summary', '')}",
    ])

    return LLMTestCase(
        input=input_text,
        actual_output=actual_output,
        context=build_context(case, response),
    )


def score_case(
    case: Dict[str, Any], response: Dict[str, Any], metrics: List[Any]
) -> Dict[str, Any]:
    test_case = build_test_case(case, response)
    metric_results = {}

    for metric in metrics:
        metric.measure(test_case)
        metric_results[metric.name] = {
            "score": metric.score,
            "reason": metric.reason,
            "success": metric.success,
        }

    final_score = sum(item["score"] for item in metric_results.values()) / len(metric_results)

    return {
        "metrics": metric_results,
        "final_score": final_score,
    }


def write_summary_csv(deepeval_results: List[Dict[str, Any]]) -> None:
    success_rows = [r for r in deepeval_results if r.get("deepeval")]
    if not success_rows:
        return

    metric_names = list(success_rows[0]["deepeval"]["metrics"].keys())
    path = REPORTS_DIR / "summary.csv"

    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["case_id", *metric_names, "final_score"])
        for row in success_rows:
            writer.writerow([
                row["case_id"],
                *[row["deepeval"]["metrics"][m]["score"] for m in metric_names],
                row["deepeval"]["final_score"],
            ])


def write_summary_md(deepeval_results: List[Dict[str, Any]]) -> None:
    success_rows = [r for r in deepeval_results if r.get("deepeval")]
    if not success_rows:
        return

    metric_names = list(success_rows[0]["deepeval"]["metrics"].keys())
    metric_averages = {
        m: sum(r["deepeval"]["metrics"][m]["score"] for r in success_rows) / len(success_rows)
        for m in metric_names
    }
    final_average = sum(r["deepeval"]["final_score"] for r in success_rows) / len(success_rows)

    lines = [
        "# Report Service DeepEval Summary",
        "",
        f"- evaluated_cases: {len(success_rows)}",
        f"- final_score_average: {final_average:.4f}",
        "",
        "## Metric Averages",
        "",
    ]
    for m, avg in metric_averages.items():
        lines.append(f"- {m}: {avg:.4f}")

    lines.extend([
        "",
        "## Case Scores",
        "",
        "| case_id | final_score |",
        "| --- | ---: |",
    ])
    for row in success_rows:
        lines.append(f"| {row['case_id']} | {row['deepeval']['final_score']:.4f} |")

    (REPORTS_DIR / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def run() -> None:
    """
    basic_cases.json의 모든 케이스를 API로 실행하고,
    deterministic + LLM-as-judge 평가를 수행해 결과를 저장한다.
    """
    validate_gms_key()

    with CASES_PATH.open("r", encoding="utf-8") as f:
        cases = json.load(f)

    from app.main import app

    client = TestClient(app)
    metrics = build_geval_metrics()

    raw_results = []
    all_results = []

    print(f"Loaded cases: {len(cases)}")

    for index, case in enumerate(cases):
        request_body = case["request"]
        case_id = f"case-{index + 1}"
        started_at = time.perf_counter()

        try:
            response = call_report_api(client, request_body)
            elapsed_ms = int((time.perf_counter() - started_at) * 1000)

            deterministic = run_deterministic_checks(response, elapsed_ms)
            deepeval = score_case(case, response, metrics)

            raw_results.append({
                "case_id": case_id,
                "request": request_body,
                "response": response,
                "measured_latency_ms": elapsed_ms,
                "success": True,
            })
            all_results.append({
                "case_id": case_id,
                "success": True,
                "deterministic": deterministic,
                "deepeval": deepeval,
            })

            print(
                f"[PASS] {case_id} "
                f"det={'OK' if deterministic['passed'] else 'FAIL'} "
                f"llm={deepeval['final_score']:.4f} "
                f"({elapsed_ms}ms)"
            )

        except Exception as e:
            elapsed_ms = int((time.perf_counter() - started_at) * 1000)

            raw_results.append({
                "case_id": case_id,
                "request": request_body,
                "error": str(e),
                "measured_latency_ms": elapsed_ms,
                "success": False,
            })
            all_results.append({
                "case_id": case_id,
                "success": False,
                "error": str(e),
            })

            print(f"[FAIL] {case_id} - {e}")

    with (REPORTS_DIR / "raw_results.json").open("w", encoding="utf-8") as f:
        json.dump(raw_results, f, ensure_ascii=False, indent=2)

    with (REPORTS_DIR / "eval_results.json").open("w", encoding="utf-8") as f:
        json.dump(all_results, f, ensure_ascii=False, indent=2)

    write_summary_csv(all_results)
    write_summary_md(all_results)

    print(f"Saved raw_results.json and eval_results.json to: {REPORTS_DIR}")


if __name__ == "__main__":
    run()
