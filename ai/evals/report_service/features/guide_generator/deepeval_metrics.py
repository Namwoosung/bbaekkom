import sys
from pathlib import Path
from typing import Any, Dict, List

from deepeval.metrics import GEval
from deepeval.test_case import LLMTestCase, LLMTestCaseParams

AI_ROOT = Path(__file__).resolve().parents[4]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from evals.report_service.deepeval_metrics import GMSJudgeModel


def _content_to_text(content: Any) -> str:
    if isinstance(content, dict):
        steps = "\n".join(
            f"  {s.get('step')}. [{s.get('timing')}] {s.get('title')}: {s.get('description')}"
            for s in content.get("guides", [])
        )
        return f"{content.get('observation', '')}\n{steps}"
    return str(content)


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
    return {"metrics": metric_results, "final_score": final_score}


def build_geval_metrics() -> List[GEval]:
    judge_model = GMSJudgeModel()
    evaluation_params = [
        LLMTestCaseParams.INPUT,
        LLMTestCaseParams.ACTUAL_OUTPUT,
        LLMTestCaseParams.CONTEXT,
    ]

    return [
        GEval(
            name="actionability",
            criteria=(
                "Evaluate whether each parenting guide provides specific, immediately actionable steps "
                "a parent can practice today. Each guide has an 'observation' summarizing child behavior "
                "and a 'guides' array of steps with title, timing, and description. "
                "Steps should offer concrete actions (not abstract principles) tied to real situations "
                "from the conversation."
            ),
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
        GEval(
            name="conversation_relevance",
            criteria=(
                "Evaluate whether the 'observation' field in each guide accurately reflects patterns, "
                "emotions, or behaviors that genuinely appeared in the child's chat sessions. "
                "Guide steps should address topics and situations drawn from actual conversations, "
                "not generic advice unrelated to the child's specific interactions."
            ),
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
        GEval(
            name="developmental_appropriateness",
            criteria=(
                "Evaluate whether the parenting guides are appropriate for the child's age and developmental level "
                "as described in the context. Advice should match the child's cognitive, emotional, and language capabilities."
            ),
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
        GEval(
            name="parent_tone",
            criteria=(
                "Evaluate whether the guides and summary are written in a warm, encouraging, and respectful tone "
                "toward parents. The language should be accessible (no jargon), supportive rather than critical, "
                "and motivating for parents to take action."
            ),
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
        GEval(
            name="summary_coherence",
            criteria=(
                "Evaluate whether parenting_recommendation_summary accurately and concisely captures the key points "
                "from the parenting_guides. It should be 2-3 sentences and reflect the most important guidance "
                "without introducing new information not covered in the guides."
            ),
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
        GEval(
            name="step_structure_quality",
            criteria=(
                "Evaluate whether each guide is well-structured: the 'observation' field concisely describes "
                "the child's relevant behavior patterns, and the 'guides' array contains at least one step "
                "where title, timing, and description form a coherent, logically ordered progression. "
                "Steps should build on each other naturally rather than being a random list of tips."
            ),
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
    ]
