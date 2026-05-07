import csv
import json
import re
import sys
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
REPORTS_DIR.mkdir(exist_ok=True)


def find_latest_llm_response_path() -> Path:
    candidates = sorted(
        LLM_RESPONSE_DIR.glob("deterministic_results_*.json"),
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
    match = re.fullmatch(r"deterministic_results_(\d{8}_v\d+)\.json", input_path.name)
    if not match:
        raise ValueError(
            f"Unexpected LLM response filename: {input_path.name}. "
            "Expected deterministic_results_YYYYMMDD_vN.json"
        )

    report_dir = REPORTS_DIR / match.group(1)
    report_dir.mkdir(parents=True, exist_ok=True)
    return report_dir


def load_llm_response_results(input_path: Path) -> List[Dict[str, Any]]:
    with input_path.open("r", encoding="utf-8") as f:
        payload = json.load(f)

    if isinstance(payload, list):
        return payload
    return payload["results"]


def build_context(row: Dict[str, Any]) -> List[str]:
    """
    실제 LLM request/response 정보를 G-Eval context 문자열로 만든다.
    """
    return [
        f"case_input_context: {json.dumps(row['input_context'], ensure_ascii=False)}",
        f"actual_llm_system_prompt: {row['llm_input']['system_prompt']}",
        f"actual_llm_user_prompt: {row['llm_input']['user_prompt']}",
        f"actual_llm_raw_response: {row['llm_output']['raw_content']}",
    ]


def build_test_case(row: Dict[str, Any]) -> LLMTestCase:
    """
    raw result 한 건을 DeepEval LLMTestCase로 변환한다.
    """
    return LLMTestCase(
        input=row["input_context"]["user_text"],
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
            "score": metric.score,
            "reason": metric.reason,
            "success": metric.success,
        }

    final_score = sum(item["score"] for item in metric_results.values()) / len(metric_results)

    return {
        "case_id": row["case_id"],
        "success": True,
        "metrics": metric_results,
        "final_score": final_score,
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
        "| case_id | final_score |",
        "| --- | ---: |",
    ])

    for row in results:
        lines.append(f"| {row['case_id']} | {row['final_score']:.4f} |")

    output_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def run() -> None:
    """
    raw_results.json의 성공 케이스를 DeepEval G-Eval로 평가한다.
    """
    if not settings.gms_key:
        raise RuntimeError("GMS_KEY가 비어 있습니다. .env에 GMS_KEY를 설정하세요.")

    llm_response_path = find_latest_llm_response_path()
    raw_results = load_llm_response_results(llm_response_path)

    success_rows = [row for row in raw_results if row["success"]]
    metrics = build_geval_metrics()
    deepeval_results = []
    report_dir = build_report_dir_for_llm_response(llm_response_path)
    deepeval_results_path = report_dir / "deepeval_results.json"
    summary_csv_path = report_dir / "summary.csv"
    summary_md_path = report_dir / "summary.md"

    print(f"Loaded LLM response results from: {llm_response_path}")
    print(f"Loaded successful raw results: {len(success_rows)}")

    for row in success_rows:
        result = score_case(row, metrics)
        deepeval_results.append(result)
        print(f"[DEEPEVAL] {row['case_id']} final_score={result['final_score']:.4f}")

    with deepeval_results_path.open("w", encoding="utf-8") as f:
        json.dump(deepeval_results, f, ensure_ascii=False, indent=2)

    write_summary_csv(deepeval_results, summary_csv_path)
    write_summary_md(deepeval_results, summary_md_path)

    print(f"Saved DeepEval results to: {deepeval_results_path}")
    print(f"Saved summary CSV to: {summary_csv_path}")
    print(f"Saved summary Markdown to: {summary_md_path}")


if __name__ == "__main__":
    run()
