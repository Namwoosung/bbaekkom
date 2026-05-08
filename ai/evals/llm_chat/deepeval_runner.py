import csv
import json
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

from deepeval.test_case import LLMTestCase

AI_ROOT = Path(__file__).resolve().parents[2]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.core.config import settings
from evals.llm_chat.deepeval_metrics import build_geval_metrics


BASE_DIR = Path(__file__).resolve().parent
REPORTS_DIR = BASE_DIR / "reports"
LLM_RESPONSE_DIR = BASE_DIR / "llm_response"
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
    match = re.fullmatch(r"llm_results_(\d{8}_v\d+)\.json", input_path.name)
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


def load_llm_response_results(input_path: Path) -> list[dict[str, Any]]:
    with input_path.open("r", encoding="utf-8") as f:
        payload = json.load(f)

    return payload["results"]


def select_success_rows(raw_results: list[dict[str, Any]]) -> list[dict[str, Any]]:
    selected_rows = []
    for row in raw_results:
        if not row.get("success"):
            print(f"[SKIP] {row.get('case_id')} - LLM response generation failed")
            continue
        selected_rows.append(row)
    return selected_rows


def build_llm_input_text(row: dict[str, Any]) -> str:
    return json.dumps(
        {"messages": row["llm_input"]["messages"]},
        ensure_ascii=False,
    )


def build_llm_output_result_text(row: dict[str, Any]) -> str:
    return json.dumps(row["llm_output"]["result"], ensure_ascii=False)


def build_context(row: dict[str, Any]) -> list[str]:
    return [
        f"llm_input: {build_llm_input_text(row)}",
        f"llm_output_result: {build_llm_output_result_text(row)}",
    ]


def build_test_case(row: dict[str, Any]) -> LLMTestCase:
    return LLMTestCase(
        input=build_llm_input_text(row),
        actual_output=row["llm_output"]["result"]["text"],
        context=build_context(row),
    )


def score_case(row: dict[str, Any], metrics: list[Any]) -> dict[str, Any]:
    test_case = build_test_case(row)
    metric_results = {}

    for metric in metrics:
        metric.measure(test_case)
        metric_results[metric.name] = {
            "score": round(float(metric.score), 4),
            "reason": metric.reason,
            "success": bool(metric.success),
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


def metric_names_from_results(results: list[dict[str, Any]]) -> list[str]:
    if not results:
        return []
    return list(results[0]["metrics"].keys())


def build_metric_averages(results: list[dict[str, Any]]) -> dict[str, float]:
    metric_names = metric_names_from_results(results)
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
    results: list[dict[str, Any]],
) -> dict[str, Any]:
    if not results:
        return {
            "generated_at": datetime.now().isoformat(),
            "source": {"llm_response_path": str(llm_response_path)},
            "summary": {
                "evaluated_cases": 0,
                "passed_cases": 0,
                "failed_cases": 0,
                "pass_rate": 0,
                "final_score_average": 0,
                "metric_averages": {},
            },
            "results": [],
        }

    passed_cases = sum(1 for row in results if row["passed"])
    return {
        "generated_at": datetime.now().isoformat(),
        "source": {"llm_response_path": str(llm_response_path)},
        "summary": {
            "evaluated_cases": len(results),
            "passed_cases": passed_cases,
            "failed_cases": len(results) - passed_cases,
            "pass_rate": round(passed_cases / len(results), 4),
            "final_score_average": round(
                sum(row["final_score"] for row in results) / len(results),
                4,
            ),
            "metric_averages": build_metric_averages(results),
        },
        "results": results,
    }


def create_summary_csv(output_path: Path, metric_names: list[str]) -> None:
    with output_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["case_id", *metric_names, "final_score", "passed", "failed_metrics"])


def append_summary_csv_row(output_path: Path, row: dict[str, Any], metric_names: list[str]) -> None:
    with output_path.open("a", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow([
            row["case_id"],
            *[row["metrics"][metric_name]["score"] for metric_name in metric_names],
            row["final_score"],
            row["passed"],
            ", ".join(row["failed_metrics"]),
        ])


def write_summary_md(results: list[dict[str, Any]], output_path: Path) -> None:
    if not results:
        output_path.write_text("# LLM Chat DeepEval Summary\n\n- evaluated_cases: 0\n", encoding="utf-8")
        return

    metric_names = metric_names_from_results(results)
    metric_averages = build_metric_averages(results)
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
    for metric_name in metric_names:
        lines.append(f"- {metric_name}: {metric_averages[metric_name]:.4f}")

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


def write_deepeval_results_json(
    *,
    llm_response_path: Path,
    results: list[dict[str, Any]],
    output_path: Path,
) -> None:
    report_payload = build_report_payload(
        llm_response_path=llm_response_path,
        results=results,
    )
    output_path.write_text(
        json.dumps(report_payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def run() -> None:
    if not settings.gms_key:
        raise RuntimeError("GMS_KEY is empty. Set GMS_KEY in .env before running DeepEval.")

    llm_response_path = find_latest_llm_response_path()
    raw_results = load_llm_response_results(llm_response_path)
    success_rows = select_success_rows(raw_results)
    if not success_rows:
        raise RuntimeError("No successful LLM response rows found.")

    metrics = build_geval_metrics()
    metric_names = [metric.name for metric in metrics]
    deepeval_results = []
    report_dir = build_report_dir_for_llm_response(llm_response_path)
    deepeval_results_path = report_dir / "deepeval_results.json"
    summary_csv_path = report_dir / "summary.csv"
    summary_md_path = report_dir / "summary.md"

    deepeval_results_path.write_text("", encoding="utf-8")
    summary_md_path.write_text("", encoding="utf-8")
    create_summary_csv(summary_csv_path, metric_names)

    print(f"Loaded latest LLM response results from: {llm_response_path}")
    print(f"Loaded successful rows: {len(success_rows)}")
    print(f"Created report directory: {report_dir}")

    for row in success_rows:
        result = score_case(row, metrics)
        deepeval_results.append(result)
        append_summary_csv_row(summary_csv_path, result, metric_names)
        print(f"[DEEPEVAL] {row['case_id']} final_score={result['final_score']:.4f}")

    write_deepeval_results_json(
        llm_response_path=llm_response_path,
        results=deepeval_results,
        output_path=deepeval_results_path,
    )
    write_summary_md(deepeval_results, summary_md_path)

    print(f"Saved DeepEval results to: {deepeval_results_path}")
    print(f"Saved summary CSV to: {summary_csv_path}")
    print(f"Saved summary Markdown to: {summary_md_path}")


if __name__ == "__main__":
    run()
