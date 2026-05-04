import argparse
import csv
import json
import sys
import time
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

import pymysql
import pymysql.cursors
from fastapi.testclient import TestClient
from pydantic_settings import BaseSettings, SettingsConfigDict

# app 패키지와 evals 패키지를 import할 수 있도록 ai 루트를 sys.path에 추가한다.
AI_ROOT = Path(__file__).resolve().parents[2]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from evals.report_service.deterministic_metrics import run_common_checks
from evals.report_service.features.guide_generator.deepeval_metrics import build_geval_metrics, score_case
from evals.report_service.features.guide_generator.deterministic_metrics import run_guide_generator_checks
from evals.report_service.features.development_analyzer.deterministic_metrics import run_development_analyzer_checks
from evals.report_service.features.word_frequency_analyzer.deterministic_metrics import run_word_frequency_checks
from app.domains.report_service.modules.development_analyzer import calculate_mlu_m
from app.domains.report_service.modules.word_frequency_analyzer import _compute_word_frequency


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


def compute_development_direct(request_body: Dict[str, Any]) -> tuple[Dict[str, Any], Dict[str, Any]]:
    """
    API를 거치지 않고 development_analyzer 모듈을 직접 호출한다.

    Returns:
        (eval_response, raw_response) 튜플.
        eval_response: mlu_score만 포함 — eval 지표 계산에 사용.
        raw_response: utterance_tokens 포함 — raw_results.json 저장용.
    """
    from app.domains.report_service.modules.development_analyzer import _kiwi

    utterances = [
        msg["content"]
        for session in request_body.get("chat_history", [])
        for msg in session.get("messages", [])
        if msg.get("sender_type") == "USER"
    ]

    utterance_tokens = []
    for utt in utterances:
        if not utt or not utt.strip():
            continue
        tokens = _kiwi.tokenize(utt)
        utterance_tokens.append({
            "utterance": utt,
            "tokens": [t.form for t in tokens],
            "count": len(tokens),
        })

    mlu_score = calculate_mlu_m(utterances)

    eval_response = {"development_status": {"mlu_score": mlu_score}}
    raw_response = {"development_status": {"mlu_score": mlu_score, "utterance_tokens": utterance_tokens}}
    return eval_response, raw_response


def compute_word_frequency_direct(request_body: Dict[str, Any]) -> tuple[Dict[str, Any], Dict[str, Any]]:
    """
    API를 거치지 않고 word_frequency_analyzer 모듈을 직접 호출한다.

    Returns:
        (eval_response, raw_response) 튜플.
        eval_response: keywords 필드만 포함 — eval 지표 계산에 사용.
        raw_response: eval_response와 동일.
    """
    utterances = [
        msg["content"]
        for session in request_body.get("chat_history", [])
        for msg in session.get("messages", [])
        if msg.get("sender_type") == "USER"
    ]

    result = _compute_word_frequency(utterances)

    keywords = {
        "total_words_spoken": result.total_words_spoken,
        "top_words": [
            {"keyword": w.word, "frequency": w.count}
            for w in result.top_words
        ],
    }

    response = {"keywords": keywords}
    return response, response


def write_summary_csv(all_results: List[Dict[str, Any]], run_dir: Path) -> None:
    deepeval_rows = [
        r for r in all_results
        if r.get("features", {}).get("guide_generator", {}).get("deepeval")
    ]
    if not deepeval_rows:
        return

    metric_names = list(deepeval_rows[0]["features"]["guide_generator"]["deepeval"]["metrics"].keys())
    path = run_dir / "summary.csv"

    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["case_id", *metric_names, "final_score"])
        for row in deepeval_rows:
            de = row["features"]["guide_generator"]["deepeval"]
            writer.writerow([
                row["case_id"],
                *[de["metrics"][m]["score"] for m in metric_names],
                de["final_score"],
            ])


def write_summary_md(all_results: List[Dict[str, Any]], run_dir: Path) -> None:
    total = len(all_results)
    success_rows = [r for r in all_results if r.get("success")]

    # operational 집계
    op_rows = [
        r["common"]["operational"] for r in success_rows
        if r.get("common", {}).get("operational")
    ]
    avg_latency = int(sum(o["measured_latency_ms"] for o in op_rows) / len(op_rows)) if op_rows else None

    lines = [
        "# Report Service Eval Summary",
        "",
        f"- total_cases: {total}",
        f"- success_cases: {len(success_rows)}",
        "",
        "## Common",
        "",
        f"- schema_validation: {sum(1 for r in success_rows if r.get('common', {}).get('required_fields', {}).get('passed'))} / {len(success_rows)} passed",
    ]
    if avg_latency is not None:
        lines.append(f"- avg_measured_latency_ms: {avg_latency}")

    # guide_generator 섹션
    deepeval_rows = [
        r for r in success_rows
        if r.get("features", {}).get("guide_generator", {}).get("deepeval")
    ]
    if deepeval_rows:
        det_rows = [
            r for r in success_rows
            if r.get("features", {}).get("guide_generator", {}).get("deterministic")
        ]
        det_pass_count = sum(
            1 for r in det_rows if r["features"]["guide_generator"]["deterministic"]["passed"]
        )
        metric_names = list(deepeval_rows[0]["features"]["guide_generator"]["deepeval"]["metrics"].keys())
        metric_averages = {
            m: sum(r["features"]["guide_generator"]["deepeval"]["metrics"][m]["score"] for r in deepeval_rows) / len(deepeval_rows)
            for m in metric_names
        }
        final_average = sum(r["features"]["guide_generator"]["deepeval"]["final_score"] for r in deepeval_rows) / len(deepeval_rows)

        lines.extend([
            "",
            "## guide_generator",
            "",
            "### Deterministic",
            "",
            f"- passed: {det_pass_count} / {len(det_rows)}",
            "",
            "### LLM Judge (GEval)",
            "",
            f"- evaluated_cases: {len(deepeval_rows)}",
            f"- final_score_average: {final_average:.4f}",
            "",
            "#### Metric Averages",
            "",
        ])
        for m, avg in metric_averages.items():
            lines.append(f"- {m}: {avg:.4f}")

        lines.extend([
            "",
            "#### Case Scores",
            "",
            "| case_id | det | final_score |",
            "| --- | :---: | ---: |",
        ])
        for row in deepeval_rows:
            det = row.get("features", {}).get("guide_generator", {}).get("deterministic", {})
            det_mark = "OK" if det.get("passed") else "FAIL"
            lines.append(f"| {row['case_id']} | {det_mark} | {row['features']['guide_generator']['deepeval']['final_score']:.4f} |")

    # development_analyzer 섹션
    dev_rows = [
        r for r in success_rows
        if r.get("features", {}).get("development_analyzer", {}).get("deterministic")
    ]
    if dev_rows:
        mlu_rows = [
            r["features"]["development_analyzer"]["deterministic"]["mlu_m_range"]
            for r in dev_rows
        ]
        evaluated = [m for m in mlu_rows if not m.get("skipped")]
        passed_count = sum(1 for m in evaluated if m.get("passed"))
        scores = [m["mlu_score"] for m in evaluated if m.get("mlu_score") is not None]
        avg_mlu = sum(scores) / len(scores) if scores else None

        lines.extend([
            "",
            "## development_analyzer",
            "",
            "### Deterministic",
            "",
            f"- mlu_m_range: {passed_count} / {len(evaluated)} passed",
        ])
        if avg_mlu is not None:
            lines.append(f"- avg_mlu_score: {avg_mlu:.2f}")

        lines.extend([
            "",
            "#### Case MLU Scores",
            "",
            "| case_id | mlu_score | passed |",
            "| --- | ---: | :---: |",
        ])
        for row, mlu in zip(dev_rows, mlu_rows):
            if mlu.get("skipped"):
                lines.append(f"| {row['case_id']} | - | SKIP |")
            else:
                mark = "OK" if mlu.get("passed") else "FAIL"
                lines.append(f"| {row['case_id']} | {mlu.get('mlu_score', '-')} | {mark} |")

    wf_rows = [
        r for r in success_rows
        if r.get("features", {}).get("word_frequency_analyzer", {}).get("deterministic")
    ]
    if wf_rows:
        schema_results = [
            r["features"]["word_frequency_analyzer"]["deterministic"]["keywords_schema"]
            for r in wf_rows
        ]
        passed_count = sum(1 for s in schema_results if s.get("passed"))
        totals = [s["total_words_spoken"] for s in schema_results if s.get("passed") and "total_words_spoken" in s]
        avg_total = sum(totals) / len(totals) if totals else None

        lines.extend([
            "",
            "## word_frequency_analyzer",
            "",
            "### Deterministic",
            "",
            f"- keywords_schema: {passed_count} / {len(wf_rows)} passed",
        ])
        if avg_total is not None:
            lines.append(f"- avg_total_words_spoken: {avg_total:.1f}")

        lines.extend([
            "",
            "#### Case Results",
            "",
            "| case_id | total_words_spoken | top_words_count | passed |",
            "| --- | ---: | ---: | :---: |",
        ])
        for row, schema in zip(wf_rows, schema_results):
            if schema.get("passed"):
                lines.append(
                    f"| {row['case_id']} "
                    f"| {schema.get('total_words_spoken', '-')} "
                    f"| {schema.get('top_words_count', '-')} "
                    f"| OK |"
                )
            else:
                lines.append(f"| {row['case_id']} | - | - | FAIL |")

    (run_dir / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


_FEATURES = ("guide_generator", "development_analyzer", "word_frequency_analyzer")


def run(feature: Optional[str] = None) -> None:
    """
    DB의 모든 프로필을 케이스로 읽어 API로 실행하고,
    deterministic + LLM-as-judge 평가를 수행해 결과를 저장한다.

    Args:
        feature: 평가할 feature 이름. None이면 전체 실행.
    """
    run_guide = feature in (None, "guide_generator")
    run_dev = feature in (None, "development_analyzer")
    run_wf = feature in (None, "word_frequency_analyzer")

    if run_guide:
        validate_gms_key()

    folder_label = feature if feature else "all"
    run_dir = REPORTS_DIR / f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{folder_label}"
    run_dir.mkdir(parents=True)

    cases = load_cases_from_db()

    from app.main import app

    client = TestClient(app)
    metrics = build_geval_metrics() if run_guide else []

    raw_results = []
    all_results = []

    label = f"[{feature}]" if feature else "[all]"
    print(f"{label} Loaded cases from DB: {len(cases)}")

    for index, case in enumerate(cases):
        request_body = case["request"]
        case_id = f"case-{index + 1}"
        started_at = time.perf_counter()

        try:
            features_result: Dict[str, Any] = {}

            if run_guide:
                response = call_report_api(client, request_body)
                elapsed_ms = int((time.perf_counter() - started_at) * 1000)
                common = run_common_checks(response, elapsed_ms)

                guide_det = run_guide_generator_checks(response)
                guide_deepeval = score_case(case, response, metrics)
                features_result["guide_generator"] = {
                    "deterministic": guide_det,
                    "deepeval": guide_deepeval,
                }
                if run_dev:
                    features_result["development_analyzer"] = {
                        "deterministic": run_development_analyzer_checks(response),
                    }
                if run_wf:
                    features_result["word_frequency_analyzer"] = {
                        "deterministic": run_word_frequency_checks(response),
                    }
                raw_response = response
            elif run_dev:
                eval_response, raw_response = compute_development_direct(request_body)
                elapsed_ms = int((time.perf_counter() - started_at) * 1000)
                common = run_common_checks(eval_response, elapsed_ms)
                features_result["development_analyzer"] = {
                    "deterministic": run_development_analyzer_checks(eval_response),
                }
            else:
                eval_response, raw_response = compute_word_frequency_direct(request_body)
                elapsed_ms = int((time.perf_counter() - started_at) * 1000)
                common = run_common_checks(eval_response, elapsed_ms)
                features_result["word_frequency_analyzer"] = {
                    "deterministic": run_word_frequency_checks(eval_response),
                }

            raw_results.append({
                "case_id": case_id,
                "request": request_body,
                "response": raw_response,
                "measured_latency_ms": elapsed_ms,
                "success": True,
            })
            all_results.append({
                "case_id": case_id,
                "success": True,
                "common": common,
                "features": features_result,
            })

            guide_info = ""
            if run_guide:
                gd = features_result["guide_generator"]
                guide_info = (
                    f"det={'OK' if gd['deterministic']['passed'] else 'FAIL'} "
                    f"llm={gd['deepeval']['final_score']:.4f} "
                )
            print(f"[PASS] {case_id} {guide_info}({elapsed_ms}ms)")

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
    parser = argparse.ArgumentParser(description="report_service eval runner")
    parser.add_argument(
        "--feature",
        choices=_FEATURES,
        default=None,
        help="평가할 feature (미지정 시 전체 실행)",
    )
    args = parser.parse_args()
    run(feature=args.feature)
