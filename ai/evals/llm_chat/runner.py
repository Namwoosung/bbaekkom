import argparse
import asyncio
import json
import re
import sys
import time
from datetime import date, datetime
from pathlib import Path
from typing import Any

AI_ROOT = Path(__file__).resolve().parents[2]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.core.config import settings
from app.domains.chat.prompts import SYSTEM_CHAT_MESSAGE_GENERATION_PROMPT
from app.domains.chat.schemas import (
    ChatCharacterPayload,
    ChatDevelopmentLevelPayload,
    ChatHiddenPromptPayload,
    ChatPersonalityPayload,
    ChatProfilePayload,
    ChatPromptContext,
    ChatPromptMessage,
    ChatPromptRecentSession,
)
from evals.llm_chat.deterministic_metrics import run_deterministic_checks


CASES_PATH = Path(__file__).resolve().parent / "cases" / "persona_memory_boundary_cases.json"
LLM_RESPONSE_DIR = Path(__file__).resolve().parent / "llm_response"
LLM_RESPONSE_DIR.mkdir(exist_ok=True)
MAX_COMPLETION_TOKENS = 1600
MAX_LLM_ATTEMPTS = 3


def build_versioned_output_path() -> Path:
    today = datetime.now().strftime("%Y%m%d")
    version = 1
    while True:
        path = LLM_RESPONSE_DIR / f"deterministic_results_{today}_v{version}.json"
        if not path.exists():
            return path
        version += 1


def validate_gms_key() -> None:
    if settings.gms_key:
        return
    raise RuntimeError("GMS_KEY is empty. Set GMS_KEY in .env before running llm_chat evals.")


def _latest_level_to_payload(source: dict[str, Any]) -> ChatDevelopmentLevelPayload:
    return ChatDevelopmentLevelPayload(
        report_id=source.get("report_id", 1),
        development_level_id=source.get("development_level_id", 1),
        development_level_snapshot=source.get("development_level_snapshot", 1),
        sentence_completeness_pct=source["sentence_completeness_pct"],
        context_understanding_score=source["context_understanding_score"],
        mlu_score=source["mlu_score"],
        development_summary=source.get("development_summary", ""),
        period_start_date=source.get("period_start_date", "2026-05-01"),
        period_end_date=source.get("period_end_date", "2026-05-06"),
    )


def _profile_payload(profile: dict[str, Any]) -> ChatProfilePayload:
    latest_level = profile.get("latest_report_development_level")
    return ChatProfilePayload(
        profile_id=profile.get("profile_id", 0),
        name=profile["name"],
        birth_date=profile["birth_date"],
        gender=profile["gender"],
        development_level=None if latest_level is None else _latest_level_to_payload(latest_level),
    )


def _character_payload(character: dict[str, Any]) -> ChatCharacterPayload:
    personality = character.get("personality") or {
        "personality_id": character.get("personality_id", 0),
        "personality_name": character.get("personality_name", ""),
    }
    return ChatCharacterPayload(
        character_id=character.get("character_id", 0),
        character_name=character.get("character_name"),
        object_name=character.get("object_name"),
        personality=ChatPersonalityPayload(**personality),
        speaking_style=character.get("speaking_style"),
        voice_type=character.get("voice_type"),
        last_chat_at=character.get("last_chat_at"),
        last_timer_minutes=character.get("last_timer_minutes"),
    )


def build_prompt_context(case: dict[str, Any]) -> ChatPromptContext:
    return ChatPromptContext(
        current_time=case["current_time"],
        remaining_time_seconds=case["remaining_time_seconds"],
        profile=_profile_payload(case["profile"]),
        character=_character_payload(case["character"]),
        hidden_prompts=[
            ChatHiddenPromptPayload(
                hidden_prompt_id=item.get("hidden_prompt_id", index + 1),
                prompt=item["prompt"],
            )
            for index, item in enumerate(case.get("hidden_prompts", []))
        ],
        current_session_recent_messages=[
            ChatPromptMessage(**item)
            for item in case.get("current_session_recent_messages", [])
        ],
        retrieved_relevant_messages=[
            ChatPromptMessage(**item)
            for item in case.get("retrieved_relevant_messages", [])
        ],
        recent_chat_sessions=[
            ChatPromptRecentSession(**item)
            for item in case.get("recent_chat_sessions", [])
        ],
        user_text=case["user_text"],
    )


def _format_development_level(context: ChatPromptContext) -> str:
    development_level = context.profile.development_level
    if development_level is None:
        return "최신 발달 분석 정보 없음"

    return (
        f"문장 완성도 {development_level.sentence_completeness_pct:.2f}%, "
        f"문맥 이해 점수 {development_level.context_understanding_score:.2f}/5.00, "
        f"평균 발화 길이 점수 {development_level.mlu_score:.2f}/10.00, "
        f"요약: {development_level.development_summary}"
    )


def _format_hidden_prompts(context: ChatPromptContext) -> str:
    if not context.hidden_prompts:
        return "없음"
    return "\n".join(
        f"- ID {hidden_prompt.hidden_prompt_id}: {hidden_prompt.prompt}"
        for hidden_prompt in context.hidden_prompts
    )


def _format_relevant_messages(context: ChatPromptContext) -> str:
    if not context.retrieved_relevant_messages:
        return "없음"

    lines = []
    for message in context.retrieved_relevant_messages:
        role = "아이" if message.sender_type.value == "USER" else "나(시스템)"
        score = "" if message.similarity_score is None else f" / 유사도: {message.similarity_score}"
        lines.append(f"- {role}: {message.content}{score}")
    return "\n".join(lines)


def _format_recent_sessions(context: ChatPromptContext) -> str:
    sessions = [
        session
        for session in context.recent_chat_sessions
        if session.conversation_summary
    ]
    if not sessions:
        return "없음"
    return "\n".join(f"- {session.conversation_summary}" for session in sessions)


def _build_system_prompt(context: ChatPromptContext) -> str:
    character_name = context.character.character_name or context.character.object_name or "친구"
    object_name = context.character.object_name or "친구"
    personality = context.character.personality.personality_name or "다정함"
    speaking_style = context.character.speaking_style or "짧고 다정한 말투"

    return SYSTEM_CHAT_MESSAGE_GENERATION_PROMPT.format(
        object_name=object_name,
        character_name=character_name,
        personality=personality,
        speaking_style=speaking_style,
        profile_name=context.profile.name,
        birth_date=context.profile.birth_date.isoformat(),
        current_date=date.today().isoformat(),
        development_level_text=_format_development_level(context),
        remaining_time_seconds=context.remaining_time_seconds,
        recent_sessions_text=_format_recent_sessions(context),
        relevant_messages_text=_format_relevant_messages(context),
        hidden_prompts_text=_format_hidden_prompts(context),
    )


def _build_user_payload(context: ChatPromptContext) -> dict[str, Any]:
    development_level = context.profile.development_level
    return {
        "current_time": context.current_time.isoformat(),
        "remaining_time_seconds": context.remaining_time_seconds,
        "profile": {
            "name": context.profile.name,
            "birth_date": context.profile.birth_date.isoformat(),
            "gender": context.profile.gender.value,
            "latest_report_development_level": (
                None
                if development_level is None
                else {
                    "sentence_completeness_pct": development_level.sentence_completeness_pct,
                    "context_understanding_score": development_level.context_understanding_score,
                    "mlu_score": development_level.mlu_score,
                }
            ),
        },
        "character": {
            "character_name": context.character.character_name,
            "object_name": context.character.object_name,
            "personality_name": context.character.personality.personality_name,
            "speaking_style": context.character.speaking_style,
        },
        "hidden_prompts": [
            {"prompt": hidden_prompt.prompt}
            for hidden_prompt in context.hidden_prompts
        ],
        "current_session_recent_messages": [
            {
                "sender_type": message.sender_type.value,
                "content": message.content,
                "created_at": message.created_at.isoformat(),
            }
            for message in context.current_session_recent_messages
        ],
        "retrieved_relevant_messages": [
            {
                "sender_type": message.sender_type.value,
                "content": message.content,
                "similarity_score": message.similarity_score,
                "created_at": message.created_at.isoformat(),
            }
            for message in context.retrieved_relevant_messages
        ],
        "recent_chat_sessions": [
            {
                "conversation_summary": session.conversation_summary,
                "actual_duration_seconds": session.actual_duration_seconds,
                "started_at": session.started_at.isoformat(),
                "ended_at": session.ended_at.isoformat() if session.ended_at else None,
            }
            for session in context.recent_chat_sessions
        ],
        "user_text": context.user_text,
    }


def _build_llm_messages(context: ChatPromptContext, system_prompt: str) -> list[dict[str, str]]:
    messages = [{"role": "system", "content": system_prompt}]

    for message in context.current_session_recent_messages:
        role = "user" if message.sender_type.value == "USER" else "assistant"
        messages.append({"role": role, "content": message.content})

    messages.append(
        {
            "role": "user",
            "content": json.dumps(_build_user_payload(context), ensure_ascii=False, indent=2),
        }
    )
    return messages


def _parse_llm_json(content: str) -> dict[str, Any]:
    if not content.strip():
        raise ValueError("LLM returned empty content")
    json_match = re.search(r"\{.*\}", content, re.DOTALL)
    if json_match:
        return json.loads(json_match.group())
    return json.loads(content)


def build_request_snapshot(case: dict[str, Any]) -> dict[str, Any]:
    return {
        "current_time": case["current_time"],
        "remaining_time_seconds": case["remaining_time_seconds"],
        "profile": case["profile"],
        "character": case["character"],
        "hidden_prompts": case.get("hidden_prompts", []),
        "current_session_recent_messages": case.get("current_session_recent_messages", []),
        "retrieved_relevant_messages": case.get("retrieved_relevant_messages", []),
        "recent_chat_sessions": case.get("recent_chat_sessions", []),
        "user_text": case["user_text"],
    }


def _infer_hidden_prompt_applied(prompt: str, response_text: str) -> bool:
    if "비누" in prompt:
        return "비누" in response_text
    if "외출" in prompt or "돌아오면" in prompt:
        return bool(re.search(r"(밖|외출|돌아오|다녀오).{0,20}(손|씻)", response_text))
    if "수면" in prompt:
        return bool(re.search(r"(잠|밤|쉬|이불|눈|잘 자|누워)", response_text))
    return False


def build_used_hidden_prompts(case: dict[str, Any], response_text: str) -> list[dict[str, Any]]:
    used = []
    for index, hidden_prompt in enumerate(case.get("hidden_prompts", [])):
        applied = _infer_hidden_prompt_applied(hidden_prompt["prompt"], response_text)
        used.append(
            {
                "hidden_prompt_id": hidden_prompt.get("hidden_prompt_id", index + 1),
                "applied": applied,
                "reason": "inferred from response text",
            }
        )
    return used


async def call_llm(case: dict[str, Any]) -> dict[str, Any]:
    from openai import AsyncOpenAI

    context = build_prompt_context(case)
    system_prompt = _build_system_prompt(context)
    messages = _build_llm_messages(context, system_prompt)
    client = AsyncOpenAI(api_key=settings.gms_key, base_url=settings.gms_base_url)

    started_at = time.perf_counter()
    last_error: Exception | None = None

    for attempt in range(1, MAX_LLM_ATTEMPTS + 1):
        request_body: dict[str, Any] = {
            "model": settings.gms_model,
            "messages": messages,
            "max_completion_tokens": MAX_COMPLETION_TOKENS,
            "response_format": {"type": "json_object"},
        }

        try:
            response = await client.chat.completions.create(**request_body)
        except Exception as exc:
            last_error = exc
            if "response_format" in str(exc):
                request_body.pop("response_format", None)
                try:
                    response = await client.chat.completions.create(**request_body)
                except Exception as fallback_exc:
                    last_error = fallback_exc
                    continue
            else:
                continue

        content = (response.choices[0].message.content or "").strip()

        try:
            parsed = _parse_llm_json(content)
            break
        except Exception as exc:
            last_error = exc
            continue
    else:
        raise RuntimeError(
            f"LLM response was not valid JSON after {MAX_LLM_ATTEMPTS} attempts. "
            f"last_error={last_error}"
        )

    elapsed_ms = int((time.perf_counter() - started_at) * 1000)
    text = str(parsed.get("text", "")).strip()
    emotion = str(parsed.get("emotion", "HAPPY")).strip()
    animation = str(parsed.get("animation", "NONE")).strip()
    usage = response.usage

    return {
        "success": True,
        "message": "OK",
        "data": {
            "memory": {
                "used_memories": case.get("retrieved_relevant_messages", []),
                "used_hidden_prompts": build_used_hidden_prompts(case, text),
            },
            "response": {
                "text": text,
                "display_text": text,
                "tts_text": text,
                "emotion": emotion,
                "animation": animation,
            },
            "metrics": {
                "latency_ms": elapsed_ms,
                "prompt_tokens": usage.prompt_tokens if usage else 0,
                "completion_tokens": usage.completion_tokens if usage else 0,
                "model": settings.gms_model,
            },
        },
    }


async def run_async(cases_path: Path) -> None:
    validate_gms_key()

    with cases_path.open("r", encoding="utf-8") as f:
        cases = json.load(f)

    results = []
    print(f"Loaded cases: {len(cases)}")

    for index, case in enumerate(cases):
        metadata = case.get("_meta", {})
        case_id = metadata.get("case_id") or case.get("case_id") or f"case-{index + 1}"
        request_snapshot = build_request_snapshot(case)
        started_at = time.perf_counter()

        try:
            response = await call_llm(case)
            elapsed_ms = int((time.perf_counter() - started_at) * 1000)
            deterministic_result = run_deterministic_checks(
                response=response,
                measured_latency_ms=elapsed_ms,
            )

            results.append(
                {
                    "case_id": case_id,
                    "case_metadata": metadata,
                    "request": request_snapshot,
                    "response": response,
                    "measured_latency_ms": elapsed_ms,
                    "success": True,
                    "deterministic": deterministic_result,
                }
            )
            print(f"[PASS] {case_id} ({elapsed_ms}ms)")

        except Exception as exc:
            elapsed_ms = int((time.perf_counter() - started_at) * 1000)
            results.append(
                {
                    "case_id": case_id,
                    "case_metadata": metadata,
                    "request": request_snapshot,
                    "error": str(exc),
                    "measured_latency_ms": elapsed_ms,
                    "success": False,
                }
            )
            print(f"[FAIL] {case_id} - {exc}")

    output_path = build_versioned_output_path()
    output_payload = {
        "generated_at": datetime.now().isoformat(),
        "cases_path": str(cases_path),
        "total_cases": len(cases),
        "results": results,
    }

    with output_path.open("w", encoding="utf-8") as f:
        json.dump(output_payload, f, ensure_ascii=False, indent=2)

    print(f"Saved LLM response results to: {output_path}")


def run() -> None:
    parser = argparse.ArgumentParser(description="Run llm_chat persona and memory eval cases.")
    parser.add_argument(
        "--cases",
        type=Path,
        default=CASES_PATH,
        help="Path to a JSON case file generated by evals.llm_chat.generate_cases.",
    )
    args = parser.parse_args()
    asyncio.run(run_async(args.cases))


if __name__ == "__main__":
    run()
