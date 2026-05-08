import csv
import json
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List

from deepeval.test_case import LLMTestCase

# app 패키지와 evals 패키지를 import할 수 있도록 ai 루트를 sys.path에 추가한다.
AI_ROOT = Path(__file__).resolve().parents[2]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.core.config import settings
from evals.llm_chat.deepeval_metrics import build_geval_metrics


REPORTS_DIR = Path(__file__).resolve().parent / "reports"
LLM_RESPONSE_DIR = Path(__file__).resolve().parent / "llm_response"
CASES_PATH = Path(__file__).resolve().parent / "cases" / "persona_memory_boundary_cases.json"
REPORTS_DIR.mkdir(exist_ok=True)


def find_latest_llm_response_path() -> Path:
    candidates = sorted(
        LLM_RESPONSE_DIR.glob("*.json"),
        key=lambda path: path.stat().st_mtime,
        reverse=True,
    )
    if not candidates:
        raise FileNotFoundError(
            f"No LLM response result files found in {LLM_RESPONSE_DIR}. "
            "Run `python -m evals.llm_chat.runner` first."
        )
    return candidates[0]


def build_report_dir_for_llm_response(input_path: Path) -> Path:
    match = re.fullmatch(r"(?:deterministic_results|llm_results)_(\d{8}_v\d+)\.json", input_path.name)
    report_name = match.group(1) if match else input_path.stem

    return create_unique_report_dir(REPORTS_DIR / report_name)


def create_unique_report_dir(base_report_dir: Path) -> Path:
    report_dir = base_report_dir
    suffix = 1

    while report_dir.exists():
        report_dir = base_report_dir.with_name(f"{base_report_dir.name} ({suffix})")
        suffix += 1

    report_dir.mkdir(parents=True)
    return report_dir


def load_case_ids(cases_path: Path) -> List[str]:
    with cases_path.open("r", encoding="utf-8") as f:
        cases = json.load(f)

    case_ids = []
    for index, case in enumerate(cases):
        metadata = case.get("_meta", {})
        case_ids.append(metadata.get("case_id") or case.get("case_id") or f"case-{index + 1}")
    return case_ids


def load_llm_response_results(input_path: Path) -> List[Dict[str, Any]]:
    with input_path.open("r", encoding="utf-8") as f:
        payload = json.load(f)

    if isinstance(payload, list):
        return payload
    return payload["results"]


def select_success_rows_for_cases(
    raw_results: List[Dict[str, Any]],
    case_ids: List[str],
) -> List[Dict[str, Any]]:
    row_by_case_id = {row["case_id"]: row for row in raw_results}
    selected_rows = []

    for case_id in case_ids:
        row = row_by_case_id.get(case_id)
        if row is None:
            print(f"[SKIP] {case_id} - LLM response result not found")
            continue
        if not row.get("success"):
            print(f"[SKIP] {case_id} - LLM response generation failed")
            continue
        selected_rows.append(row)

    return selected_rows


def build_llm_input_text(row: Dict[str, Any]) -> str:
    """
    DeepEval에 넘길 실제 LLM 입력만 문자열로 만든다.
    """
    return json.dumps(
        {
            "messages": [
                {
                    "role": "system",
                    "content": row["llm_input"]["system_prompt"],
                },
                {
                    "role": "user",
                    "content": row["llm_input"]["user_prompt"],
                },
            ]
        },
        ensure_ascii=False,
    )


def build_context(row: Dict[str, Any]) -> List[str]:
    """
    Give the judge explicit structured context so metric-specific evidence can be extracted.
    """
    return [
        f"case_metadata: {json.dumps({key: row.get(key) for key in ['scenario', 'expected_hidden_prompt_behavior', 'notes']}, ensure_ascii=False)}",
        f"input_context: {json.dumps(row['input_context'], ensure_ascii=False)}",
        f"llm_input: {build_llm_input_text(row)}",
        f"llm_raw_output: {row['llm_output']['raw_content']}",
    ]


def build_test_case(row: Dict[str, Any]) -> LLMTestCase:
    """
    raw result 한 건을 DeepEval LLMTestCase로 변환한다.
    """
    return LLMTestCase(
        input=build_llm_input_text(row),
        actual_output=row["llm_output"]["result"]["text"],
        context=build_context(row),
    )


def score_case(row: Dict[str, Any], metrics: List[Any]) -> Dict[str, Any]:
    """
    성공한 raw result 한 건에 대해 모든 G-Eval metric을 실행한다.
    """
    test_case = build_test_case(row)
    metric_results = {}

    for metric in metrics:
        metric.measure(test_case)
        metric_results[metric.name] = {
            "score": round(metric.score, 4),
            "reason": metric.reason,
            "success": metric.success,
        }

    final_score = round(
        sum(item["score"] for item in metric_results.values()) / len(metric_results),
        4,
    )
    failed_metrics = [
        metric_name
        for metric_name, metric_result in metric_results.items()
        if not metric_result["success"]
    ]

    return {
        "case_id": row["case_id"],
        "passed": not failed_metrics,
        "final_score": final_score,
        "failed_metrics": failed_metrics,
        "metrics": metric_results,
    }


def build_metric_averages(results: List[Dict[str, Any]]) -> Dict[str, float]:
    metric_names = list(results[0]["metrics"].keys())
    return {
        metric_name: round(
            sum(row["metrics"][metric_name]["score"] for row in results) / len(results),
            4,
        )
        for metric_name in metric_names
    }


def build_report_payload(
    *,
    llm_response_path: Path,
    results: List[Dict[str, Any]],
) -> Dict[str, Any]:
    metric_averages = build_metric_averages(results)
    final_score_average = round(
        sum(row["final_score"] for row in results) / len(results),
        4,
    )
    passed_cases = sum(1 for row in results if row["passed"])

    return {
        "generated_at": datetime.now().isoformat(),
        "source": {
            "cases_path": str(CASES_PATH),
            "llm_response_path": str(llm_response_path),
        },
        "summary": {
            "evaluated_cases": len(results),
            "passed_cases": passed_cases,
            "failed_cases": len(results) - passed_cases,
            "pass_rate": round(passed_cases / len(results), 4),
            "final_score_average": final_score_average,
            "metric_averages": metric_averages,
        },
        "results": results,
    }


def write_summary_csv(results: List[Dict[str, Any]], output_path: Path) -> None:
    """
    case별 metric 점수와 final score를 CSV로 저장한다.
    """
    metric_names = list(results[0]["metrics"].keys())

    with output_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["case_id", *metric_names, "final_score"])

        for row in results:
            writer.writerow([
                row["case_id"],
                *[row["metrics"][metric_name]["score"] for metric_name in metric_names],
                row["final_score"],
            ])


def write_summary_md(results: List[Dict[str, Any]], output_path: Path) -> None:
    """
    전체 평균과 case별 final score를 Markdown으로 저장한다.
    """
    metric_names = list(results[0]["metrics"].keys())
    metric_averages = {
        metric_name: sum(row["metrics"][metric_name]["score"] for row in results) / len(results)
        for metric_name in metric_names
    }
    final_average = sum(row["final_score"] for row in results) / len(results)

    lines = [
        "# LLM Chat DeepEval Summary",
        "",
        f"- evaluated_cases: {len(results)}",
        f"- passed_cases: {sum(1 for row in results if row['passed'])}",
        f"- final_score_average: {final_average:.4f}",
        "",
        "## Metric Averages",
        "",
    ]

    for metric_name, average in metric_averages.items():
        lines.append(f"- {metric_name}: {average:.4f}")

    lines.extend([
        "",
        "## Case Scores",
        "",
        "| case_id | passed | final_score | failed_metrics |",
        "| --- | --- | ---: | --- |",
    ])

    for row in results:
        failed_metrics = ", ".join(row["failed_metrics"])
        lines.append(
            f"| {row['case_id']} | {row['passed']} | {row['final_score']:.4f} | {failed_metrics} |"
        )

    output_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def run() -> None:
    """
    최신 LLM response 결과의 성공 케이스를 DeepEval G-Eval로 평가한다.
    """
    if not settings.gms_key:
        raise RuntimeError("GMS_KEY가 비어 있습니다. .env에 GMS_KEY를 설정하세요.")

    llm_response_path = find_latest_llm_response_path()
    case_ids = load_case_ids(CASES_PATH)
    raw_results = load_llm_response_results(llm_response_path)

    success_rows = select_success_rows_for_cases(raw_results, case_ids)
    metrics = build_geval_metrics()
    deepeval_results = []
    report_dir = build_report_dir_for_llm_response(llm_response_path)
    deepeval_results_path = report_dir / "deepeval_results.json"
    summary_csv_path = report_dir / "summary.csv"
    summary_md_path = report_dir / "summary.md"

    print(f"Loaded LLM response results from: {llm_response_path}")
    print(f"Loaded eval cases from: {CASES_PATH}")
    print(f"Loaded successful matched raw results: {len(success_rows)}")

    if not success_rows:
        raise RuntimeError("No successful LLM response rows matched the eval cases.")

    for row in success_rows:
        result = score_case(row, metrics)
        deepeval_results.append(result)
        print(f"[DEEPEVAL] {row['case_id']} final_score={result['final_score']:.4f}")

    report_payload = build_report_payload(
        llm_response_path=llm_response_path,
        results=deepeval_results,
    )

    with deepeval_results_path.open("w", encoding="utf-8") as f:
        json.dump(report_payload, f, ensure_ascii=False, indent=2)

    write_summary_csv(deepeval_results, summary_csv_path)
    write_summary_md(deepeval_results, summary_md_path)

    print(f"Saved DeepEval results to: {deepeval_results_path}")
    print(f"Saved summary CSV to: {summary_csv_path}")
    print(f"Saved summary Markdown to: {summary_md_path}")


if __name__ == "__main__":
    run()
