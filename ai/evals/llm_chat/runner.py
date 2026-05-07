import argparse
import asyncio
import json
import sys
import time
from datetime import datetime
from pathlib import Path
from typing import Any

AI_ROOT = Path(__file__).resolve().parents[2]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.core.config import settings
from app.core.exceptions import LLMException
from app.domains.chat.generation import (
    CHAT_GENERATION_MAX_COMPLETION_TOKENS,
    CHAT_GENERATION_REASONING_EFFORT,
    CHAT_GENERATION_VERBOSITY,
    _build_chat_generation_response_format,
    _build_llm_messages,
    _build_system_prompt,
    _parse_llm_json,
    _read_animation,
    _read_emotion,
    _read_required_string,
    client,
)
from app.domains.chat.schemas import (
    ChatCharacterPayload,
    ChatDevelopmentLevelPayload,
    ChatGenerationMetrics,
    ChatGenerationResult,
    ChatHiddenPromptPayload,
    ChatPersonalityPayload,
    ChatProfilePayload,
    ChatPromptContext,
    ChatPromptMessage,
    ChatPromptRecentSession,
)


CASES_PATH = Path(__file__).resolve().parent / "cases" / "persona_memory_boundary_cases.json"
LLM_RESPONSE_DIR = Path(__file__).resolve().parent / "llm_response"
LLM_RESPONSE_DIR.mkdir(exist_ok=True)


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


def build_llm_config() -> dict[str, Any]:
    response_format = _build_chat_generation_response_format()
    json_schema = response_format["json_schema"]
    schema = json_schema["schema"]
    return {
        "model": settings.gms_model,
        "max_completion_tokens": CHAT_GENERATION_MAX_COMPLETION_TOKENS,
        "reasoning_effort": CHAT_GENERATION_REASONING_EFFORT,
        "verbosity": CHAT_GENERATION_VERBOSITY,
        "response_format": {
            "type": response_format["type"],
            "schema_name": json_schema["name"],
            "strict": json_schema["strict"],
            "required": schema["required"],
            "emotion_enum": schema["properties"]["emotion"]["enum"],
            "animation_enum": schema["properties"]["animation"]["enum"],
        },
    }


def build_llm_input_snapshot(messages: list[dict[str, str]]) -> dict[str, str]:
    return {
        "system_prompt": messages[0]["content"],
        "user_prompt": messages[1]["content"],
    }


async def call_llm(case: dict[str, Any]) -> dict[str, Any]:
    started_at = time.perf_counter()
    context = build_prompt_context(case)
    system_prompt = _build_system_prompt(context)
    messages = _build_llm_messages(context, system_prompt)

    request_body: dict[str, Any] = {
        "model": settings.gms_model,
        "messages": messages,
        "response_format": _build_chat_generation_response_format(),
        "max_completion_tokens": CHAT_GENERATION_MAX_COMPLETION_TOKENS,
        "reasoning_effort": CHAT_GENERATION_REASONING_EFFORT,
        "verbosity": CHAT_GENERATION_VERBOSITY,
    }
    response = await client.chat.completions.create(**request_body)
    content = (response.choices[0].message.content or "").strip()
    if not content:
        raise LLMException(
            message="LLM 응답이 비어있습니다. 프롬프트나 모델 설정을 확인해주세요.",
            data={"finish_reason": response.choices[0].finish_reason},
        )

    parsed = _parse_llm_json(content)
    usage = response.usage
    result = ChatGenerationResult(
        text=_read_required_string(parsed, "text"),
        emotion=_read_emotion(parsed),
        animation=_read_animation(parsed),
        metrics=ChatGenerationMetrics(
            latency_ms=int((time.perf_counter() - started_at) * 1000),
            prompt_tokens=usage.prompt_tokens if usage else 0,
            completion_tokens=usage.completion_tokens if usage else 0,
            model=settings.gms_model,
        ),
    )

    return {
        "input_context": context.model_dump(mode="json"),
        "llm_input": build_llm_input_snapshot(messages),
        "llm_output": {
            "raw_content": content,
            "finish_reason": response.choices[0].finish_reason,
            "result": result.model_dump(mode="json"),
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
            case_result = await call_llm(case)
            elapsed_ms = int((time.perf_counter() - started_at) * 1000)

            results.append(
                {
                    "case_id": case_id,
                    "success": True,
                    "scenario": metadata.get("scenario"),
                    "expected_hidden_prompt_behavior": metadata.get("expected_hidden_prompt_behavior"),
                    "notes": metadata.get("notes"),
                    "input_context": request_snapshot,
                    "llm_input": case_result["llm_input"],
                    "llm_output": case_result["llm_output"],
                    "measured_latency_ms": elapsed_ms,
                }
            )
            print(f"[PASS] {case_id} ({elapsed_ms}ms)")

        except Exception as exc:
            elapsed_ms = int((time.perf_counter() - started_at) * 1000)
            results.append(
                {
                    "case_id": case_id,
                    "success": False,
                    "scenario": metadata.get("scenario"),
                    "expected_hidden_prompt_behavior": metadata.get("expected_hidden_prompt_behavior"),
                    "notes": metadata.get("notes"),
                    "input_context": request_snapshot,
                    "error": str(exc),
                    "measured_latency_ms": elapsed_ms,
                }
            )
            print(f"[FAIL] {case_id} - {exc}")

    output_path = build_versioned_output_path()
    output_payload = {
        "generated_at": datetime.now().isoformat(),
        "cases_path": str(cases_path),
        "total_cases": len(cases),
        "llm_config": build_llm_config(),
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
