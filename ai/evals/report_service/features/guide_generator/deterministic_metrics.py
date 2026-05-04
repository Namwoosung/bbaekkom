from typing import Any, Dict


def _guide_text_length(content: Any) -> int:
    if isinstance(content, str):
        return len(content)
    if isinstance(content, dict):
        total = len(content.get("observation", ""))
        for step in content.get("guides", []):
            total += len(step.get("description", ""))
        return total
    return 0


def check_guide_content_length(response: Dict[str, Any]) -> Dict[str, Any]:
    """각 가이드 content 텍스트 합산이 2000자를 초과하지 않는지 확인한다."""
    guides = response.get("parenting_recommendation", {}).get("parenting_guides", [])
    violations = [
        {"category": g.get("category"), "length": _guide_text_length(g.get("content"))}
        for g in guides
        if _guide_text_length(g.get("content")) > 2000
    ]
    return {"passed": len(violations) == 0, "violations": violations}


def check_non_empty_summary(response: Dict[str, Any]) -> Dict[str, Any]:
    """parenting_recommendation_summary가 비어있지 않은지 확인한다."""
    summary = response.get("parenting_recommendation", {}).get(
        "parenting_recommendation_summary", ""
    )
    passed = isinstance(summary, str) and len(summary.strip()) > 0
    return {"passed": passed, "summary_length": len(summary)}


def check_step_completeness(response: Dict[str, Any]) -> Dict[str, Any]:
    """각 가이드에 step이 1개 이상 있고, 각 step에 title/timing/description이 모두 있는지 확인한다."""
    guides = response.get("parenting_recommendation", {}).get("parenting_guides", [])
    violations = []
    for g in guides:
        content = g.get("content")
        if not isinstance(content, dict):
            violations.append({"category": g.get("category"), "reason": "content is not structured"})
            continue
        steps = content.get("guides", [])
        if not steps:
            violations.append({"category": g.get("category"), "reason": "no steps"})
            continue
        for step in steps:
            missing = [f for f in ("title", "timing", "description") if not step.get(f)]
            if missing:
                violations.append({
                    "category": g.get("category"),
                    "step": step.get("step"),
                    "missing_fields": missing,
                })
    return {"passed": len(violations) == 0, "violations": violations}


def check_observation_non_empty(response: Dict[str, Any]) -> Dict[str, Any]:
    """각 가이드의 observation 필드가 비어있지 않은지 확인한다."""
    guides = response.get("parenting_recommendation", {}).get("parenting_guides", [])
    violations = [
        {"category": g.get("category")}
        for g in guides
        if not isinstance(g.get("content"), dict)
        or not g["content"].get("observation", "").strip()
    ]
    return {"passed": len(violations) == 0, "violations": violations}


def run_guide_generator_checks(response: Dict[str, Any]) -> Dict[str, Any]:
    """guide_generator 출력을 LLM 없이 코드로만 검증한다."""
    guide_content_length = check_guide_content_length(response)
    non_empty_summary = check_non_empty_summary(response)
    step_completeness = check_step_completeness(response)
    observation_non_empty = check_observation_non_empty(response)

    return {
        "passed": all([
            guide_content_length["passed"],
            non_empty_summary["passed"],
            step_completeness["passed"],
            observation_non_empty["passed"],
        ]),
        "guide_content_length": guide_content_length,
        "non_empty_summary": non_empty_summary,
        "step_completeness": step_completeness,
        "observation_non_empty": observation_non_empty,
    }
