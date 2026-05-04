from typing import Any, Dict

_MLU_M_MIN: float = 0.0
_MLU_M_MAX: float = 10.0
_PCT_MIN: float = 0.0
_PCT_MAX: float = 100.0


def check_mlu_m_range(response: Dict[str, Any]) -> Dict[str, Any]:
    """mlu_m 값이 유효 범위(0.0 ~ 10.0) 내에 있는지 확인한다."""
    mlu_m = response.get("development_status", {}).get("mlu_score")
    if mlu_m is None:
        return {"passed": True, "skipped": True, "reason": "mlu_score not in response"}
    passed = _MLU_M_MIN <= mlu_m <= _MLU_M_MAX
    return {"passed": passed, "mlu_score": mlu_m, "skipped": False}


def check_sentence_completeness_range(response: Dict[str, Any]) -> Dict[str, Any]:
    """sentence_completeness_pct 값이 유효 범위(0.0 ~ 100.0) 내에 있는지 확인한다."""
    pct = response.get("development_status", {}).get("sentence_completeness_pct")
    if pct is None:
        return {"passed": True, "skipped": True, "reason": "sentence_completeness_pct not in response"}
    passed = _PCT_MIN <= pct <= _PCT_MAX
    return {"passed": passed, "sentence_completeness_pct": pct, "skipped": False}


def run_development_analyzer_checks(response: Dict[str, Any]) -> Dict[str, Any]:
    """development_analyzer 출력을 LLM 없이 코드로만 검증한다."""
    mlu_m_range = check_mlu_m_range(response)
    sentence_completeness = check_sentence_completeness_range(response)
    return {
        "passed": mlu_m_range["passed"] and sentence_completeness["passed"],
        "mlu_m_range": mlu_m_range,
        "sentence_completeness": sentence_completeness,
    }
