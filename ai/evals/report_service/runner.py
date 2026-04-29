import csv
import json
import sys
import time
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List

import pymysql
import pymysql.cursors
from deepeval.test_case import LLMTestCase
from fastapi.testclient import TestClient
from pydantic_settings import BaseSettings, SettingsConfigDict

# app 패키지와 evals 패키지를 import할 수 있도록 ai 루트를 sys.path에 추가한다.
AI_ROOT = Path(__file__).resolve().parents[2]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from evals.report_service.deepeval_metrics import build_geval_metrics
from evals.report_service.deterministic_metrics import run_deterministic_checks


REPORTS_DIR = Path(__file__).resolve().parent / "reports"
REPORTS_DIR.mkdir(exist_ok=True)

_SQL = """
SELECT
    p.profile_id,
    p.name,
    p.birth_date,
    p.gender,
    p.development_level,
    cs.chat_session_id,
    cs.started_at AS start_at,
    cs.ended_at   AS end_at,
    c.character_id,
    c.personality_id,
    hp.prompt     AS hidden_prompt,
    cm.chat_message_id,
    cm.sender_type,
    cm.content
FROM profiles p
JOIN characters c       ON c.profile_id       = p.profile_id
JOIN chat_sessions cs   ON cs.character_id    = c.character_id
JOIN chat_messages cm   ON cm.chat_session_id = cs.chat_session_id
LEFT JOIN (
    SELECT character_id, MIN(hidden_prompt_id) AS first_id
    FROM hidden_prompts
    GROUP BY character_id
) hp_min ON hp_min.character_id = c.character_id
LEFT JOIN hidden_prompts hp ON hp.hidden_prompt_id = hp_min.first_id
ORDER BY p.profile_id, cs.chat_session_id, cm.chat_message_id
"""


class _DbSettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[3] / ".env",
        extra="ignore",
    )
    mysql_host: str = "localhost"
    mysql_port: int = 3307
    mysql_username: str = "root"
    mysql_root_password: str = ""
    mysql_database: str = "bbaekkom"


_db_settings = _DbSettings()


def _connect_db() -> pymysql.Connection:
    return pymysql.connect(
        host=_db_settings.mysql_host,
        port=_db_settings.mysql_port,
        user=_db_settings.mysql_username,
        password=_db_settings.mysql_root_password,
        database=_db_settings.mysql_database,
        charset="utf8mb4",
        cursorclass=pymysql.cursors.DictCursor,
    )


def load_cases_from_db() -> List[Dict[str, Any]]:
    """
    MySQL DB에서 profiles/characters/chat_sessions/chat_messages를 JOIN해
    ReportRequest 형태의 케이스 목록을 반환한다.
    각 profile이 하나의 케이스가 된다.
    """
    conn = _connect_db()
    try:
        with conn.cursor() as cur:
            cur.execute(_SQL)
            rows = cur.fetchall()
    finally:
        conn.close()

    # profile_id → profile 메타 + sessions 집계
    profiles: Dict[int, Dict[str, Any]] = {}
    sessions: Dict[int, Dict[str, Any]] = {}  # chat_session_id → session dict

    for row in rows:
        pid = row["profile_id"]
        sid = row["chat_session_id"]

        if pid not in profiles:
            profiles[pid] = {
                "profile_id": pid,
                "name": row["name"],
                "birth_date": row["birth_date"].isoformat() if hasattr(row["birth_date"], "isoformat") else row["birth_date"],
                "gender": row["gender"],
                "development_level": row["development_level"],
                "chat_history": [],
                "_session_ids": [],
            }

        if sid not in sessions:
            session = {
                "chat_session_id": sid,
                "start_at": row["start_at"].isoformat() if row["start_at"] else None,
                "end_at": row["end_at"].isoformat() if row["end_at"] else None,
                "character_info": {
                    "character_id": row["character_id"],
                    "personality_id": row["personality_id"],
                    "hidden_prompt": row["hidden_prompt"] or "",
                },
                "messages": [],
            }
            sessions[sid] = session
            profiles[pid]["_session_ids"].append(sid)

        sessions[sid]["messages"].append({
            "chat_message_id": row["chat_message_id"],
            "sender_type": row["sender_type"],
            "content": row["content"],
        })

    for pid, profile in profiles.items():
        profile["chat_history"] = [sessions[sid] for sid in profile.pop("_session_ids")]

    return [{"request": profile} for profile in profiles.values()]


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
        f"[{g['category']}] {g['content'].get('observation', '')[:80]}"
        if isinstance(g.get("content"), dict)
        else f"[{g['category']}] {str(g.get('content', ''))[:80]}"
        for g in guides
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
    def _content_to_text(content: Any) -> str:
        if isinstance(content, dict):
            steps = "\n".join(
                f"  {s.get('step')}. [{s.get('timing')}] {s.get('title')}: {s.get('description')}"
                for s in content.get("guides", [])
            )
            return f"{content.get('observation', '')}\n{steps}"
        return str(content)

    actual_output = "\n\n".join([
        *(f"[{g['category']}]\n{_content_to_text(g['content'])}" for g in parenting.get("parenting_guides", [])),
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


def write_summary_csv(deepeval_results: List[Dict[str, Any]], run_dir: Path) -> None:
    success_rows = [r for r in deepeval_results if r.get("deepeval")]
    if not success_rows:
        return

    metric_names = list(success_rows[0]["deepeval"]["metrics"].keys())
    path = run_dir / "summary.csv"

    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["case_id", *metric_names, "final_score"])
        for row in success_rows:
            writer.writerow([
                row["case_id"],
                *[row["deepeval"]["metrics"][m]["score"] for m in metric_names],
                row["deepeval"]["final_score"],
            ])


def write_summary_md(deepeval_results: List[Dict[str, Any]], run_dir: Path) -> None:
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

    (run_dir / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def run() -> None:
    """
    DB의 모든 프로필을 케이스로 읽어 API로 실행하고,
    deterministic + LLM-as-judge 평가를 수행해 결과를 저장한다.
    """
    validate_gms_key()

    cases = load_cases_from_db()
    run_dir = REPORTS_DIR / datetime.now().strftime("%Y%m%d_%H%M%S")
    run_dir.mkdir(parents=True)

    from app.main import app

    client = TestClient(app)
    metrics = build_geval_metrics()

    raw_results = []
    all_results = []

    print(f"Loaded cases from DB: {len(cases)}")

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

    with (run_dir / "raw_results.json").open("w", encoding="utf-8") as f:
        json.dump(raw_results, f, ensure_ascii=False, indent=2, default=str)

    with (run_dir / "eval_results.json").open("w", encoding="utf-8") as f:
        json.dump(all_results, f, ensure_ascii=False, indent=2)

    write_summary_csv(all_results, run_dir)
    write_summary_md(all_results, run_dir)

    print(f"Saved results to: {run_dir}")


if __name__ == "__main__":
    run()
