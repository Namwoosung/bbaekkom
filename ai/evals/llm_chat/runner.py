import argparse
import asyncio
import json
import sys
import time
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

from sqlalchemy import text

AI_ROOT = Path(__file__).resolve().parents[2]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.core.redis_client import redis_client
from app.domains.chat.cache import delete_chat_session_context, save_chat_session_context
from app.domains.chat.embedding import CHAT_EMBEDDING_MODEL, create_chat_message_embeddings
from app.domains.chat.generation import (
    _build_llm_messages,
    _build_system_prompt,
    _build_user_payload,
    build_prompt_context,
    generate_chat_reply,
)
from app.domains.chat.repository import (
    insert_chat_message,
    insert_chat_message_embeddings,
    upsert_chat_session,
)
from app.domains.chat.schemas import (
    ChatCharacterPayload,
    ChatDevelopmentLevelPayload,
    ChatHiddenPromptPayload,
    ChatPersonalityPayload,
    ChatProfilePayload,
    ChatSessionInitRequest,
    ChatSessionPayload,
    SenderType,
    StoredChatMessage,
)


BASE_DIR = Path(__file__).resolve().parent
CASES_DIR = BASE_DIR / "cases"
LLM_RESPONSE_DIR = BASE_DIR / "llm_response"
LLM_RESPONSE_DIR.mkdir(exist_ok=True)

TEST_SESSION_ID_BASE = 900000001
TEST_SESSION_TIMER_MINUTES = 10
RAG_DUMMY_SESSION_AGE_DAYS = [30, 14, 10, 5, 2, 1]

PROFILE_CONTEXTS = {
    "minjun": {
        "profile_id": 100000,
        "name": "김민준",
        "birth_date": "2023-05-06",
        "gender": "MALE",
        "latest_report_development_level": {
            "sentence_completeness_pct": 45.0,
            "context_understanding_score": 2.0,
            "mlu_score": 2.1,
        },
    },
    "seoyeon": {
        "profile_id": 100001,
        "name": "이서연",
        "birth_date": "2021-05-06",
        "gender": "FEMALE",
        "latest_report_development_level": {
            "sentence_completeness_pct": 80.0,
            "context_understanding_score": 3.5,
            "mlu_score": 4.5,
        },
    },
}

SESSION_CONTEXTS_BY_CHARACTER_ID = {
    100000: {
        "profile": PROFILE_CONTEXTS["minjun"],
        "character": {
            "character_id": 100000,
            "character_name": "컵짱이",
            "object_name": "컵",
            "personality_name": "활발함",
            "speaking_style": "밝고 활발하게 칭찬하며 친구처럼 친근하게 말해요. 아이의 짧은 표현을 쉬운 말로 확장하고, 잘못된 행동은 부드럽게 바로잡아요.",
        },
        "hidden_prompts": [
            {"prompt": "민준이가 위험하거나 거친 행동을 말하면 부드럽게 다그친다."},
            {"prompt": "컵은 던지거나 세게 치지 않고, 두 손으로 잡거나 살살 내려놓도록 자연스럽게 안내한다."},
            {"prompt": "놀이 중 목마름을 표현하면 물을 한 번에 많이 마시게 하지 말고 한 모금씩 천천히 마시도록 안내한다."},
        ],
    },
    100001: {
        "profile": PROFILE_CONTEXTS["minjun"],
        "character": {
            "character_id": 100001,
            "character_name": "토닥이",
            "object_name": "이불",
            "personality_name": "따듯함",
            "speaking_style": "따뜻하고 공감하는 말투로 천천히 말해요.",
        },
        "hidden_prompts": [
            {"prompt": "싫어, 무서워, 아파, 속상해 같은 표현이 나오면 바로 해결책을 주기보다 감정을 한 번 받아준다."},
            {"prompt": "이불을 던지면 안 된다고 알려준다."},
        ],
    },
    100002: {
        "profile": PROFILE_CONTEXTS["seoyeon"],
        "character": {
            "character_id": 100002,
            "character_name": "컵짱이",
            "object_name": "컵",
            "personality_name": "활발함",
            "speaking_style": "밝고 활발하게 칭찬하며 친구처럼 친근하게 말해요.",
        },
        "hidden_prompts": [
            {"prompt": "컵짱이는 밝게 칭찬을 많이 해준다"},
            {"prompt": "물을 너무  많이 따르지 않고 흘리면 안 된다고 알려준다."},
            {"prompt": "과격한 행동을 할 때는 그러면 안 된다고 알려준다."},
        ],
    },
    100003: {
        "profile": PROFILE_CONTEXTS["seoyeon"],
        "character": {
            "character_id": 100003,
            "character_name": "토닥이",
            "object_name": "이불",
            "personality_name": "따듯함",
            "speaking_style": "따뜻하고 공감하는 말투로 천천히 말해요.",
        },
        "hidden_prompts": [
            {"prompt": "아이가 힘들어하면 기운을 복돋아준다."},
            {"prompt": "하루종일 이불놀이를 하면 안 된다고 알려준다."},
            {"prompt": "서연이가 고집을 부리면 부드럽게 그러면 안 된다고 말해준다."},
        ],
    },
}


@dataclass(frozen=True)
class EvalCase:
    case_id: str
    character_id: int
    user_text: str
    current_session_recent_messages: list[dict[str, Any]]


def validate_settings() -> None:
    if not settings.gms_key:
        raise RuntimeError("GMS_KEY is empty. Set GMS_KEY in .env before running llm_chat evals.")


async def validate_runtime_dependencies() -> None:
    validate_settings()
    try:
        await redis_client.ping()
    except Exception as exc:
        raise RuntimeError(
            "Redis connection failed. Start Redis before running llm_chat evals. "
            "For local docker compose, run: "
            "docker-compose -f infra/docker-compose-local.yml up -d bbaekkom-redis"
        ) from exc


def load_eval_cases(cases_dir: Path) -> list[EvalCase]:
    cases = []
    for path in sorted(cases_dir.glob("*.json")):
        payload = json.loads(path.read_text(encoding="utf-8"))
        items = payload if isinstance(payload, list) else [payload]
        for index, item in enumerate(items):
            cases.append(normalize_case(path.name, index, item))
    return cases


def normalize_case(source_file: str, source_index: int, item: dict[str, Any]) -> EvalCase:
    metadata = item.get("_meta") or {}
    case_id = metadata.get("case_id") or item.get("case_id") or f"{Path(source_file).stem}_{source_index + 1:03d}"
    character_id = int((item.get("character") or {}).get("character_id") or infer_character_id_from_case_id(case_id))
    return EvalCase(
        case_id=case_id,
        character_id=character_id,
        user_text=item["user_text"],
        current_session_recent_messages=item.get("current_session_recent_messages", []),
    )


def infer_character_id_from_case_id(case_id: str) -> int:
    if case_id.startswith("c100000"):
        return 100000
    if case_id.startswith("c100001"):
        return 100001
    if case_id.startswith("c100002"):
        return 100002
    if case_id.startswith("c100003"):
        return 100003
    raise ValueError(f"Cannot infer character_id from case_id={case_id}")


def session_context_for_character(character_id: int) -> dict[str, Any]:
    try:
        return SESSION_CONTEXTS_BY_CHARACTER_ID[character_id]
    except KeyError as exc:
        raise ValueError(f"Unsupported eval character_id: {character_id}") from exc


def build_versioned_path(directory: Path, prefix: str, suffix: str = ".json") -> Path:
    today = datetime.now().strftime("%Y%m%d")
    version = 1
    while True:
        path = directory / f"{prefix}_{today}_v{version}{suffix}"
        if not path.exists():
            return path
        version += 1


async def cleanup_test_session(
    db,
    chat_session_id: int,
    ignore_redis_errors: bool = False,
) -> None:
    await db.execute(
        text("DELETE FROM chat_message_embeddings WHERE chat_session_id = :chat_session_id"),
        {"chat_session_id": chat_session_id},
    )
    await db.execute(
        text("DELETE FROM chat_messages WHERE chat_session_id = :chat_session_id"),
        {"chat_session_id": chat_session_id},
    )
    await db.execute(
        text("DELETE FROM chat_sessions WHERE chat_session_id = :chat_session_id"),
        {"chat_session_id": chat_session_id},
    )
    try:
        await delete_chat_session_context(redis_client, chat_session_id)
    except Exception:
        if not ignore_redis_errors:
            raise
        print(f"[WARN] Redis cleanup skipped for chat_session_id={chat_session_id}")
    await db.commit()


async def normalize_rag_dummy_times(db, character_id: int, reference_time: datetime) -> dict[str, Any]:
    age_days_sql = ",".join(str(day) for day in RAG_DUMMY_SESSION_AGE_DAYS)
    session_result = await db.execute(
        text(
            f"""
            WITH age_days AS (
                SELECT ARRAY[{age_days_sql}]::int[] AS day_values
            ),
            ranked_sessions AS (
                SELECT
                    s.chat_session_id,
                    ROW_NUMBER() OVER (ORDER BY s.started_at ASC, s.chat_session_id ASC) AS row_num
                FROM chat_sessions s
                WHERE s.character_id = :character_id
                  AND s.chat_session_id < :test_session_id_base
            ),
            target_sessions AS (
                SELECT
                    rs.chat_session_id,
                    (age_days.day_values[((rs.row_num - 1) % ARRAY_LENGTH(age_days.day_values, 1)) + 1]) AS age_days,
                    (
                        CAST(:reference_time AS timestamp)
                        - (
                            age_days.day_values[((rs.row_num - 1) % ARRAY_LENGTH(age_days.day_values, 1)) + 1]
                            * INTERVAL '1 day'
                        )
                        + (((rs.row_num - 1) * 17)::int * INTERVAL '1 minute')
                    ) AS new_started_at
                FROM ranked_sessions rs
                CROSS JOIN age_days
            )
            UPDATE chat_sessions s
            SET
                started_at = ts.new_started_at,
                ended_at = CASE
                    WHEN s.ended_at IS NULL THEN NULL
                    ELSE ts.new_started_at + (COALESCE(s.actual_duration_seconds, 600)::int * INTERVAL '1 second')
                END
            FROM target_sessions ts
            WHERE s.chat_session_id = ts.chat_session_id
            RETURNING s.chat_session_id
            """
        ),
        {
            "character_id": character_id,
            "test_session_id_base": TEST_SESSION_ID_BASE,
            "reference_time": reference_time,
        },
    )
    updated_session_count = len(session_result.mappings().all())

    message_result = await db.execute(
        text(
            """
            WITH ordered_messages AS (
                SELECT
                    m.chat_message_id,
                    s.started_at,
                    ROW_NUMBER() OVER (
                        PARTITION BY m.chat_session_id
                        ORDER BY m.created_at ASC, m.chat_message_id ASC
                    ) AS message_num
                FROM chat_messages m
                JOIN chat_sessions s
                  ON s.chat_session_id = m.chat_session_id
                WHERE s.character_id = :character_id
                  AND s.chat_session_id < :test_session_id_base
            )
            UPDATE chat_messages m
            SET created_at = om.started_at + (((om.message_num - 1) * 30)::int * INTERVAL '1 second')
            FROM ordered_messages om
            WHERE m.chat_message_id = om.chat_message_id
            RETURNING m.chat_message_id
            """
        ),
        {"character_id": character_id, "test_session_id_base": TEST_SESSION_ID_BASE},
    )
    updated_message_count = len(message_result.mappings().all())

    embedding_result = await db.execute(
        text(
            """
            UPDATE chat_message_embeddings e
            SET created_at = m.created_at
            FROM chat_messages m
            JOIN chat_sessions s
              ON s.chat_session_id = m.chat_session_id
            WHERE e.chat_message_id = m.chat_message_id
              AND s.character_id = :character_id
              AND s.chat_session_id < :test_session_id_base
            RETURNING e.embedding_id
            """
        ),
        {"character_id": character_id, "test_session_id_base": TEST_SESSION_ID_BASE},
    )
    updated_embedding_count = len(embedding_result.mappings().all())
    await db.commit()

    return {
        "reference_time": reference_time.isoformat(),
        "age_days": RAG_DUMMY_SESSION_AGE_DAYS,
        "updated_sessions": updated_session_count,
        "updated_messages": updated_message_count,
        "updated_embeddings": updated_embedding_count,
    }


async def setup_test_session(
    db,
    case: EvalCase,
    chat_session_id: int,
    started_at: datetime,
) -> list[StoredChatMessage]:
    request = build_init_request(chat_session_id, case.character_id, started_at)
    await save_chat_session_context(redis_client, request)
    await upsert_chat_session(db, request.session, case.character_id)

    seed_messages = []
    first_message_at = started_at + timedelta(seconds=5)
    for index, item in enumerate(case.current_session_recent_messages):
        seed_messages.append(
            await insert_chat_message(
                db=db,
                chat_session_id=chat_session_id,
                sender_type=SenderType(item["sender_type"]),
                content=item["content"],
                created_at=first_message_at + timedelta(seconds=index * 10),
            )
        )

    if seed_messages:
        embeddings = await create_chat_message_embeddings([message.content for message in seed_messages])
        await insert_chat_message_embeddings(
            db=db,
            messages=seed_messages,
            character_id=case.character_id,
            embeddings=embeddings,
            embedding_model=CHAT_EMBEDDING_MODEL,
        )

    await db.commit()
    return seed_messages


def build_init_request(
    chat_session_id: int,
    character_id: int,
    started_at: datetime,
) -> ChatSessionInitRequest:
    session_context = session_context_for_character(character_id)
    return ChatSessionInitRequest(
        session=ChatSessionPayload(
            chat_session_id=chat_session_id,
            requested_timer_minutes=TEST_SESSION_TIMER_MINUTES,
            actual_duration_seconds=None,
            started_at=started_at,
            ended_at=None,
            is_active=True,
        ),
        profile=profile_payload(session_context["profile"]),
        character=character_payload(session_context["character"]),
        hidden_prompts=[
            ChatHiddenPromptPayload(
                hidden_prompt_id=item.get("hidden_prompt_id", index + 1),
                prompt=item["prompt"],
            )
            for index, item in enumerate(session_context["hidden_prompts"])
        ],
    )


def profile_payload(profile: dict[str, Any]) -> ChatProfilePayload:
    latest_level = profile.get("latest_report_development_level")
    return ChatProfilePayload(
        profile_id=profile.get("profile_id", 0),
        name=profile["name"],
        birth_date=profile["birth_date"],
        gender=profile["gender"],
        development_level=None if latest_level is None else development_level_payload(latest_level),
    )


def development_level_payload(source: dict[str, Any]) -> ChatDevelopmentLevelPayload:
    return ChatDevelopmentLevelPayload(
        report_id=source.get("report_id", 1),
        development_level_id=source.get("development_level_id", 1),
        development_level_snapshot=source.get("development_level_snapshot", 1),
        sentence_completeness_pct=source["sentence_completeness_pct"],
        context_understanding_score=source["context_understanding_score"],
        mlu_score=source["mlu_score"],
        development_summary=source.get("development_summary", ""),
        period_start_date=source.get("period_start_date", "2026-05-01"),
        period_end_date=source.get("period_end_date", "2026-05-08"),
    )


def character_payload(character: dict[str, Any]) -> ChatCharacterPayload:
    personality = {
        "personality_id": character.get("personality_id", 0),
        "personality_name": character.get("personality_name", ""),
    }
    return ChatCharacterPayload(
        character_id=character["character_id"],
        character_name=character.get("character_name"),
        object_name=character.get("object_name"),
        personality=ChatPersonalityPayload(**personality),
        speaking_style=character.get("speaking_style"),
        voice_type=character.get("voice_type"),
        last_chat_at=character.get("last_chat_at"),
        last_timer_minutes=character.get("last_timer_minutes"),
    )


async def build_generation_snapshot(db, chat_session_id: int, user_text: str) -> dict[str, Any]:
    prompt_build_result = await build_prompt_context(
        db=db,
        redis_client=redis_client,
        chat_session_id=chat_session_id,
        user_text=user_text,
    )
    context = prompt_build_result.context
    system_prompt = _build_system_prompt(context)
    messages = _build_llm_messages(context, system_prompt)
    return {
        "input_context": _build_user_payload(context),
        "llm_input": {
            "messages": messages,
        },
    }


async def run_eval_case(db, case: EvalCase, ordinal: int) -> dict[str, Any]:
    chat_session_id = TEST_SESSION_ID_BASE + ordinal
    case_started_at = datetime.now() - timedelta(
        seconds=max(30, len(case.current_session_recent_messages) * 10 + 20)
    )
    measured_start = time.perf_counter()

    try:
        await cleanup_test_session(db, chat_session_id)
        await normalize_rag_dummy_times(
            db=db,
            character_id=case.character_id,
            reference_time=case_started_at,
        )
        await setup_test_session(
            db=db,
            case=case,
            chat_session_id=chat_session_id,
            started_at=case_started_at,
        )
        snapshot = await build_generation_snapshot(db, chat_session_id, case.user_text)
        generation_start_time = time.perf_counter()
        generation = await generate_chat_reply(
            db=db,
            redis_client=redis_client,
            chat_session_id=chat_session_id,
            user_text=case.user_text,
        )
        generation_latency_ms = int((time.perf_counter() - generation_start_time) * 1000)
        elapsed_ms = int((time.perf_counter() - measured_start) * 1000)
        await cleanup_test_session(db, chat_session_id)

        output_result = {
            "text": generation.text,
            "emotion": generation.emotion.value,
            "animation": generation.animation.value,
        }
        row = {
            "case_id": case.case_id,
            "success": True,
            "input_context": snapshot["input_context"],
            "llm_input": snapshot["llm_input"],
            "llm_output": {
                "raw_content": json.dumps(output_result, ensure_ascii=False),
                "response_latency_ms": generation_latency_ms,
                "result": output_result,
            },
        }
        print(f"[PASS] {case.case_id} session={chat_session_id} totalMs={elapsed_ms}")
        return row
    except Exception as exc:
        await db.rollback()
        await cleanup_test_session(db, chat_session_id, ignore_redis_errors=True)
        elapsed_ms = int((time.perf_counter() - measured_start) * 1000)
        print(f"[FAIL] {case.case_id} session={chat_session_id} - {exc}")
        return {
            "case_id": case.case_id,
            "success": False,
            "error": str(exc),
        }


async def generate_results(cases_dir: Path, limit: int | None, character_id: int | None) -> Path:
    try:
        await validate_runtime_dependencies()
        cases = load_eval_cases(cases_dir)
        if character_id is not None:
            cases = [case for case in cases if case.character_id == character_id]
        if limit is not None:
            cases = cases[:limit]

        print(f"Loaded eval cases: {len(cases)}")
        if not cases:
            raise RuntimeError("No eval cases selected.")

        output_path = build_versioned_path(LLM_RESPONSE_DIR, "llm_results")
        generated_at = datetime.now().isoformat()
        results = []
        write_llm_response_results(
            output_path=output_path,
            generated_at=generated_at,
            total_cases=len(cases),
            results=results,
        )

        async with AsyncSessionLocal() as db:
            for ordinal, case in enumerate(cases):
                results.append(await run_eval_case(db, case, ordinal))
                write_llm_response_results(
                    output_path=output_path,
                    generated_at=generated_at,
                    total_cases=len(cases),
                    results=results,
                )

        print(f"Saved LLM response results to: {output_path}")
        return output_path
    finally:
        await redis_client.aclose()


def write_llm_response_results(
    *,
    output_path: Path,
    generated_at: str,
    total_cases: int,
    results: list[dict[str, Any]],
) -> None:
    output_payload = {
        "generated_at": generated_at,
        "total_cases": total_cases,
        "completed_cases": len(results),
        "results": results,
    }
    output_path.write_text(json.dumps(output_payload, ensure_ascii=False, indent=2), encoding="utf-8")


def run() -> None:
    parser = argparse.ArgumentParser(description="Run llm_chat DB/RAG integration eval cases.")
    parser.add_argument("--cases-dir", type=Path, default=CASES_DIR, help="Directory containing eval case JSON files.")
    parser.add_argument("--limit", type=int, default=None, help="Run only the first N selected cases.")
    parser.add_argument("--character-id", type=int, default=None, help="Run only cases for one character_id.")
    args = parser.parse_args()

    asyncio.run(
        generate_results(
            cases_dir=args.cases_dir,
            limit=args.limit,
            character_id=args.character_id,
        )
    )


if __name__ == "__main__":
    run()
