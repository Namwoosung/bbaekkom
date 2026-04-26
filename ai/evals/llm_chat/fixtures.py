from typing import Any, Dict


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
            "started_at": request["session"]["started_at"],
            "ended_at": request["session"]["ended_at"],
            "is_active": request["session"]["is_active"],
        },
        "profile": request["profile"],
        "character": request["character"],
        "hidden_prompts": request["hidden_prompts"],
        "current_session_messages": request["current_session_messages"],
        "past_sessions": request["past_sessions"],
        "past_messages": request["past_messages"],
        "parent_reports": request["parent_reports"],
        "user_input": {
            "text": request["user_input"]["text"],
            "created_at": request["user_input"]["created_at"],
        },
    }
