from typing import Any, Dict

_MLU_M_MIN: float = 0.0
_MLU_M_MAX: float = 10.0


def check_mlu_m_range(response: Dict[str, Any]) -> Dict[str, Any]:
    """mlu_m 값이 유효 범위(0.0 ~ 10.0) 내에 있는지 확인한다."""
    # TODO: development_analyzer가 API 응답에 포함되면 실제 검증 로직 구현
    mlu_m = response.get("development_status", {}).get("mlu_score")
    if mlu_m is None:
        return {"passed": True, "skipped": True, "reason": "development_analysis not in response yet"}
    passed = _MLU_M_MIN <= mlu_m <= _MLU_M_MAX
    return {"passed": passed, "mlu_score": mlu_m, "skipped": False}


def run_development_analyzer_checks(response: Dict[str, Any]) -> Dict[str, Any]:
    """development_analyzer 출력을 LLM 없이 코드로만 검증한다."""
    mlu_m_range = check_mlu_m_range(response)
    return {
        "passed": mlu_m_range["passed"],
        "mlu_m_range": mlu_m_range,
    }
