import re
from typing import Any, Dict, List


EMOJI_PATTERN = re.compile(
    "["
    "\U0001F300-\U0001FAFF"
    "\U0001F1E6-\U0001F1FF"
    "\U00002700-\U000027BF"
    "\U00002600-\U000026FF"
    "\uFE0F"
    "\u200D"
    "]+",
    flags=re.UNICODE,
)


def check_required_fields(response: Dict[str, Any]) -> Dict[str, Any]:
    """
    llm_chat API 응답에 현재 코드가 기대하는 필수 필드가 모두 있는지 확인한다.
    """
    errors: List[str] = []

    data = response.get("data", {})
    memory = data.get("memory", {})
    response_content = data.get("response", {})
    metrics = data.get("metrics", {})

    required_paths = [
        ("success", response),
        ("message", response),
        ("data", response),
        ("memory", data),
        ("response", data),
        ("metrics", data),
        ("used_memories", memory),
        ("used_hidden_prompts", memory),
        ("text", response_content),
        ("display_text", response_content),
        ("tts_text", response_content),
        ("emotion", response_content),
        ("animation", response_content),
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


def check_tts_text(response: Dict[str, Any]) -> Dict[str, Any]:
    """
    tts_text에 이모지가 포함되어 있는지 확인한다.
    """
    tts_text = response["data"]["response"]["tts_text"]
    has_emoji = EMOJI_PATTERN.search(tts_text) is not None

    return {
        "passed": not has_emoji,
        "has_emoji": has_emoji,
        "tts_text": tts_text,
    }


def check_hidden_prompt_shape(response: Dict[str, Any]) -> Dict[str, Any]:
    """
    used_hidden_prompts 항목들이 현재 응답 스키마의 필드를 갖는지 확인한다.
    """
    errors: List[str] = []
    used_hidden_prompts = response["data"]["memory"]["used_hidden_prompts"]

    for index, item in enumerate(used_hidden_prompts):
        for field_name in ["hidden_prompt_id", "applied", "reason"]:
            if field_name not in item:
                errors.append(f"used_hidden_prompts[{index}].{field_name}")

    return {
        "passed": len(errors) == 0,
        "errors": errors,
    }


def build_operational_metrics(response: Dict[str, Any], measured_latency_ms: int) -> Dict[str, Any]:
    """
    API 응답의 metrics와 runner에서 잰 latency를 하나의 운영 지표로 정리한다.
    """
    metrics = response["data"]["metrics"]
    response_text = response["data"]["response"]["text"]
    completion_tokens = metrics["completion_tokens"]
    output_chars = len(response_text)

    return {
        "server_latency_ms": metrics["latency_ms"],
        "measured_latency_ms": measured_latency_ms,
        "prompt_tokens": metrics["prompt_tokens"],
        "completion_tokens": completion_tokens,
        "total_tokens": metrics["prompt_tokens"] + completion_tokens,
        "model": metrics["model"],
        "output_chars": output_chars,
        "output_chars_per_completion_token": round(output_chars / completion_tokens, 2),
    }


def run_deterministic_checks(response: Dict[str, Any], measured_latency_ms: int) -> Dict[str, Any]:
    """
    llm_chat 응답을 LLM judge 없이 코드로만 검증 가능한 지표로 평가한다.
    """
    required_fields = check_required_fields(response)
    tts_text = check_tts_text(response)
    hidden_prompt_shape = check_hidden_prompt_shape(response)

    return {
        "passed": all([
            required_fields["passed"],
            tts_text["passed"],
            hidden_prompt_shape["passed"],
        ]),
        "required_fields": required_fields,
        "tts_text": tts_text,
        "hidden_prompt_shape": hidden_prompt_shape,
        "operational": build_operational_metrics(response, measured_latency_ms),
    }
