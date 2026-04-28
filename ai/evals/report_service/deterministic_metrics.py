from typing import Any, Dict, List


def check_required_fields(response: Dict[str, Any]) -> Dict[str, Any]:
    """
    report_service API 응답에 필수 필드가 모두 있는지 확인한다.
    """
    errors: List[str] = []

    parenting = response.get("parenting_recommendation", {})
    metrics = response.get("metrics", {})

    required_paths = [
        ("profile_id", response),
        ("parenting_recommendation", response),
        ("metrics", response),
        ("parenting_guides", parenting),
        ("parenting_recommendation_summary", parenting),
        ("latency_ms", metrics),
        ("prompt_tokens", metrics),
        ("completion_tokens", metrics),
        ("model", metrics),
    ]

    for field_name, parent in required_paths:
        if field_name not in parent:
            errors.append(field_name)

    return {
        "passed": len(errors) == 0,
        "errors": errors,
    }


def check_guide_content_length(response: Dict[str, Any]) -> Dict[str, Any]:
    """
    각 가이드 content가 2000자를 초과하지 않는지 확인한다.
    """
    guides = response.get("parenting_recommendation", {}).get("parenting_guides", [])
    violations = [
        {"category": g.get("category"), "length": len(g.get("content", ""))}
        for g in guides
        if len(g.get("content", "")) > 2000
    ]

    return {
        "passed": len(violations) == 0,
        "violations": violations,
    }


def check_non_empty_summary(response: Dict[str, Any]) -> Dict[str, Any]:
    """
    parenting_recommendation_summary가 비어있지 않은지 확인한다.
    """
    summary = response.get("parenting_recommendation", {}).get(
        "parenting_recommendation_summary", ""
    )
    passed = isinstance(summary, str) and len(summary.strip()) > 0

    return {
        "passed": passed,
        "summary_length": len(summary),
    }


def build_operational_metrics(
    response: Dict[str, Any], measured_latency_ms: int
) -> Dict[str, Any]:
    """
    API 응답의 metrics와 runner에서 잰 latency를 운영 지표로 정리한다.
    """
    metrics = response.get("metrics", {})
    completion_tokens = metrics.get("completion_tokens", 0)

    return {
        "server_latency_ms": metrics.get("latency_ms"),
        "measured_latency_ms": measured_latency_ms,
        "prompt_tokens": metrics.get("prompt_tokens"),
        "completion_tokens": completion_tokens,
        "total_tokens": metrics.get("prompt_tokens", 0) + completion_tokens,
        "model": metrics.get("model"),
    }


def run_deterministic_checks(
    response: Dict[str, Any], measured_latency_ms: int
) -> Dict[str, Any]:
    """
    report_service 응답을 LLM judge 없이 코드로만 검증 가능한 지표로 평가한다.
    """
    required_fields = check_required_fields(response)
    guide_content_length = check_guide_content_length(response)
    non_empty_summary = check_non_empty_summary(response)

    return {
        "passed": all([
            required_fields["passed"],
            guide_content_length["passed"],
            non_empty_summary["passed"],
        ]),
        "required_fields": required_fields,
        "guide_content_length": guide_content_length,
        "non_empty_summary": non_empty_summary,
        "operational": build_operational_metrics(response, measured_latency_ms),
    }
