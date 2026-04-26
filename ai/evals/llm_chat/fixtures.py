from typing import Any, Dict


def _stringify_personality(character: Dict[str, Any]) -> Dict[str, Any]:
    """
    basic_cases.json의 character.personality 객체를 ChatRequest가 받는 문자열로 바꾼다.
    """
    normalized = dict(character)
    normalized["personality"] = character["personality"]["personality_name"]

    return normalized


def build_chat_request(case: Dict[str, Any]) -> Dict[str, Any]:
    """
    basic_cases.json의 단일 케이스를 /api/v1/chat/talk 요청 body로 변환한다.
    """
    request = case["request"]

    return {
        "session": {
            "chat_session_id": request["session"]["chat_session_id"],
            "actual_duration_seconds": request["session"]["actual_duration_seconds"],
            "requested_timer_minutes": request["session"]["requested_timer_minutes"],
        },
        "profile": request["profile"],
        "character": _stringify_personality(request["character"]),
        "hidden_prompt": request["hidden_prompts"],
        "past_sessions": request["past_sessions"],
        "past_messages": request["past_messages"],
        "parent_reports": request["parent_reports"],
        "user_input": {
            "text": request["user_input"]["text"]
        },
    }
