import csv
import json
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
RAW_RESULTS_PATH = REPORTS_DIR / "raw_results.json"
DEEPEVAL_RESULTS_PATH = REPORTS_DIR / "deepeval_results.json"
SUMMARY_CSV_PATH = REPORTS_DIR / "summary.csv"
SUMMARY_MD_PATH = REPORTS_DIR / "summary.md"


def build_context(row: Dict[str, Any]) -> List[str]:
    """
    raw result의 request/response 정보를 G-Eval context 문자열로 만든다.
    """
    request = row["request"]
    response = row["response"]
    character = request["character"]
    profile = request["profile"]
    hidden_prompts = request["hidden_prompts"]
    used_hidden_prompts = response["data"]["memory"]["used_hidden_prompts"]

    return [
        f"child_profile: name={profile['name']}, birth_date={profile['birth_date']}, development_level={profile['development_level']}",
        f"character: name={character['character_name']}, object={character['object_name']}, personality={character['personality']['personality_name']}, speaking_style={character['speaking_style']}",
        f"hidden_prompts: {json.dumps(hidden_prompts, ensure_ascii=False)}",
        f"used_hidden_prompts: {json.dumps(used_hidden_prompts, ensure_ascii=False)}",
        f"display_text: {response['data']['response']['display_text']}",
        f"tts_text: {response['data']['response']['tts_text']}",
    ]


def build_test_case(row: Dict[str, Any]) -> LLMTestCase:
    """
    raw result 한 건을 DeepEval LLMTestCase로 변환한다.
    """
    return LLMTestCase(
        input=row["request"]["user_input"]["text"],
        actual_output=row["response"]["data"]["response"]["text"],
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


def write_summary_csv(results: List[Dict[str, Any]]) -> None:
    """
    case별 metric 점수와 final score를 CSV로 저장한다.
    """
    metric_names = list(results[0]["metrics"].keys())

    with SUMMARY_CSV_PATH.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["case_id", *metric_names, "final_score"])

        for row in results:
            writer.writerow([
                row["case_id"],
                *[row["metrics"][metric_name]["score"] for metric_name in metric_names],
                row["final_score"],
            ])


def write_summary_md(results: List[Dict[str, Any]]) -> None:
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

    SUMMARY_MD_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")


def run() -> None:
    """
    raw_results.json의 성공 케이스를 DeepEval G-Eval로 평가한다.
    """
    if not settings.gms_key:
        raise RuntimeError("GMS_KEY가 비어 있습니다. .env에 GMS_KEY를 설정하세요.")

    with RAW_RESULTS_PATH.open("r", encoding="utf-8") as f:
        raw_results = json.load(f)

    success_rows = [row for row in raw_results if row["success"]]
    metrics = build_geval_metrics()
    deepeval_results = []

    print(f"Loaded successful raw results: {len(success_rows)}")

    for row in success_rows:
        result = score_case(row, metrics)
        deepeval_results.append(result)
        print(f"[DEEPEVAL] {row['case_id']} final_score={result['final_score']:.4f}")

    with DEEPEVAL_RESULTS_PATH.open("w", encoding="utf-8") as f:
        json.dump(deepeval_results, f, ensure_ascii=False, indent=2)

    write_summary_csv(deepeval_results)
    write_summary_md(deepeval_results)

    print(f"Saved DeepEval results to: {DEEPEVAL_RESULTS_PATH}")
    print(f"Saved summary CSV to: {SUMMARY_CSV_PATH}")
    print(f"Saved summary Markdown to: {SUMMARY_MD_PATH}")


if __name__ == "__main__":
    run()
