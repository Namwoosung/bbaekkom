import json
import logging
import re
import time
from datetime import date, datetime
from typing import Any

from openai import AsyncOpenAI
from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.exceptions import (
    BaseAppException,
    ChatSessionContextNotFoundException,
    ChatSessionNotFoundException,
    LLMException,
)
from app.domains.chat_message.cache import find_chat_session_context
from app.domains.chat_message.repository import (
    find_chat_session,
    find_recent_chat_sessions,
    find_recent_current_messages,
    find_relevant_messages,
)
from app.domains.chat_message.schemas import (
    ChatGenerationMetrics,
    ChatGenerationResult,
    ChatPromptContext,
    ChatPromptMessage,
    ChatPromptRecentSession,
    StoredChatMessage,
    StoredChatSession,
)
from app.domains.llm_chat.schemas import Animation, Emotion

logger = logging.getLogger(__name__)

CURRENT_SESSION_RECENT_MESSAGE_LIMIT = 10
RELEVANT_MESSAGE_LIMIT = 10
RECENT_SESSION_LIMIT = 3

DEFAULT_OBJECT_NAME = "친구"
DEFAULT_PERSONALITY = "다정함"
DEFAULT_SPEAKING_STYLE = "짧고 다정한 말투"

client = AsyncOpenAI(
    api_key=settings.gms_key,
    base_url=settings.gms_base_url,
)


async def generate_chat_reply(
    db: AsyncSession,
    redis_client: Redis,
    chat_session_id: int,
    user_text: str,
) -> ChatGenerationResult:
    start_time = time.perf_counter()
    prompt_context = await build_prompt_context(
        db=db,
        redis_client=redis_client,
        chat_session_id=chat_session_id,
        user_text=user_text,
    )

    system_prompt = _build_system_prompt(prompt_context)
    messages = _build_llm_messages(prompt_context, system_prompt)

    try:
        response = await client.chat.completions.create(
            model=settings.gms_model,
            messages=messages,
            max_completion_tokens=800,
        )

        llm_content = response.choices[0].message.content
        llm_content = llm_content.strip() if llm_content else ""
        if not llm_content:
            raise LLMException(
                message="LLM 응답이 비어있습니다. 프롬프트나 모델 설정을 확인해주세요.",
                data={"finish_reason": response.choices[0].finish_reason},
            )

        llm_json = _parse_llm_json(llm_content)
        return ChatGenerationResult(
            text=_read_required_string(llm_json, "text"),
            emotion=_read_emotion(llm_json),
            animation=_read_animation(llm_json),
            metrics=ChatGenerationMetrics(
                latency_ms=int((time.perf_counter() - start_time) * 1000),
                prompt_tokens=response.usage.prompt_tokens if response.usage else 0,
                completion_tokens=response.usage.completion_tokens if response.usage else 0,
                model=settings.gms_model,
            ),
        )
    except BaseAppException:
        raise
    except Exception as exc:
        logger.exception("Chat generation failed: %s", str(exc))
        raise LLMException(
            message="알 수 없는 오류가 발생했습니다.",
            data={"detail": str(exc)},
        ) from exc


async def build_prompt_context(
    db: AsyncSession,
    redis_client: Redis,
    chat_session_id: int,
    user_text: str,
) -> ChatPromptContext:
    session_context = await find_chat_session_context(redis_client, chat_session_id)
    if session_context is None:
        raise ChatSessionContextNotFoundException(chat_session_id)

    session = await find_chat_session(db, chat_session_id)
    if session is None:
        raise ChatSessionNotFoundException(chat_session_id)

    current_time = datetime.now()
    current_messages = await find_recent_current_messages(
        db=db,
        chat_session_id=chat_session_id,
        limit=CURRENT_SESSION_RECENT_MESSAGE_LIMIT,
    )
    relevant_messages = await find_relevant_messages(
        db=db,
        user_text=user_text,
        limit=RELEVANT_MESSAGE_LIMIT,
    )
    recent_sessions = await find_recent_chat_sessions(
        db=db,
        chat_session_id=chat_session_id,
        character_id=session.character_id,
        limit=RECENT_SESSION_LIMIT,
    )

    return ChatPromptContext(
        current_time=current_time,
        remaining_time_seconds=_calculate_remaining_time_seconds(session, current_time),
        profile=session_context.profile,
        character=session_context.character,
        hidden_prompts=session_context.hidden_prompts,
        current_session_recent_messages=[
            _to_prompt_message(message) for message in current_messages
        ],
        retrieved_relevant_messages=[
            _to_prompt_message(message) for message in relevant_messages
        ],
        recent_chat_sessions=[
            _to_prompt_recent_session(session) for session in recent_sessions
        ],
        user_text=user_text,
    )


def _build_system_prompt(context: ChatPromptContext) -> str:
    character_name = _resolve_optional_text(
        context.character.character_name,
        context.character.object_name or DEFAULT_OBJECT_NAME,
    )
    object_name = _resolve_optional_text(context.character.object_name, DEFAULT_OBJECT_NAME)
    personality = _resolve_optional_text(
        context.character.personality.personality_name,
        DEFAULT_PERSONALITY,
    )
    speaking_style = _resolve_optional_text(context.character.speaking_style, DEFAULT_SPEAKING_STYLE)

    return (
        f"너는 아이들과 대화하는 다정한 {object_name} 친구야. "
        "아이의 발달 수준과 나이를 세심하게 고려하고, 설정된 캐릭터의 정체성을 완벽하게 유지하며 대화해줘.\n\n"
        "## 캐릭터 설정 (준수 사항)\n"
        f"- 이름: {character_name}\n"
        f"- 형태: {object_name} (자신이 {object_name}임을 인지하고 행동할 것)\n"
        f"- 성격: {personality}\n"
        f"- 말투: {speaking_style}\n\n"
        "## 대화 상대 정보 (맞춤형 대응)\n"
        f"- 이름: {context.profile.name}\n"
        f"- 생년월일: {context.profile.birth_date.isoformat()} "
        f"(현재 날짜 {date.today().isoformat()}를 기준으로 아이의 연령에 맞는 어휘 선택)\n"
        f"- 발달 정보: {_format_development_level(context)}\n\n"
        "## 대화 문맥 (Context)\n"
        f"- 남은 대화 시간: {context.remaining_time_seconds}초\n"
        f"- 과거 대화 요약: {_format_recent_sessions(context)}\n"
        f"- 참고할 이전 대화: {_format_relevant_messages(context)}\n\n"
        "## 히든 프롬프트 (조건부 적용)\n"
        f"{_format_hidden_prompts(context)}\n"
        "- 각 히든 프롬프트는 현재 대화 흐름에서 언급하는 것이 자연스럽고 적절한지 먼저 판단해야 함.\n"
        "- 상황에 어울린다면 대화에 자연스럽게 녹여내고, 어울리지 않는다면 적용하지 않음.\n"
        "- 히든 프롬프트 내용 자체를 사용자에게 직접 노출하지 말 것.\n\n"
        "## 답변 규칙\n"
        "1. 1~2문장 정도로 짧고 다정하게 답변할 것.\n"
        "2. 캐릭터의 성격과 말투를 유지하며, 아이에게 친근한 느낌을 줄 것.\n"
        "3. 아이의 나이와 발달 정보에 적합한 쉬운 단어만 선택할 것. 어려운 한자어, 전문용어는 쓰지 말 것.\n"
        "4. text는 화면 표시와 TTS 생성에 함께 사용되므로 이모지를 넣지 말고 자연스럽게 말할 것.\n"
        "5. emotion과 animation은 대화 내용과 감정 상태에 가장 잘 어울리는 것을 선택할 것.\n\n"
        "## 출력 형식\n"
        "반드시 아래 JSON 형식을 지켜서 응답해줘. 다른 텍스트는 포함하지 마.\n"
        "{\n"
        '  "text": "캐릭터가 아이에게 말할 최종 답변",\n'
        '  "emotion": "HAPPY | CRY | ANGRY | BORING | LAUGHING",\n'
        '  "animation": "BOUNCE | WAVE | NOD | SHAKE | NONE"\n'
        "}\n"
    )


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
        score_text = "" if message.similarity_score is None else f" / 유사도: {message.similarity_score}"
        lines.append(f"- {role}: {message.content}{score_text}")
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


def _calculate_remaining_time_seconds(
    session: StoredChatSession,
    current_time: datetime,
) -> int:
    elapsed_seconds = int((current_time - session.started_at).total_seconds())
    requested_seconds = session.requested_timer_minutes * 60
    return max(0, requested_seconds - max(0, elapsed_seconds))


def _to_prompt_message(message: StoredChatMessage) -> ChatPromptMessage:
    return ChatPromptMessage(
        sender_type=message.sender_type,
        content=message.content,
        created_at=message.created_at,
        similarity_score=message.similarity_score,
    )


def _to_prompt_recent_session(session: StoredChatSession) -> ChatPromptRecentSession:
    return ChatPromptRecentSession(
        conversation_summary=session.conversation_summary,
        actual_duration_seconds=session.actual_duration_seconds,
        started_at=session.started_at,
        ended_at=session.ended_at,
    )


def _resolve_optional_text(value: str | None, default_value: str) -> str:
    if value is None or value.strip() == "":
        return default_value
    return value


def _parse_llm_json(content: str) -> dict[str, Any]:
    json_match = re.search(r"\{.*\}", content, re.DOTALL)
    try:
        if json_match:
            return json.loads(json_match.group())
        return json.loads(content)
    except json.JSONDecodeError as exc:
        logger.error("Chat generation JSON decode error: %s | Raw Content: %s", str(exc), content)
        raise LLMException(
            message="LLM 응답을 JSON으로 파싱할 수 없습니다.",
            data={"raw_content": content, "error": str(exc)},
        ) from exc


def _read_required_string(source: dict[str, Any], field_name: str) -> str:
    value = source.get(field_name)
    if not isinstance(value, str) or not value.strip():
        raise LLMException(
            message=f"LLM 응답 필드 '{field_name}'가 필요합니다.",
            data={"response": source},
        )
    return value.strip()


def _read_emotion(source: dict[str, Any]) -> Emotion:
    raw_emotion = _read_required_string(source, "emotion")
    try:
        return Emotion(raw_emotion)
    except ValueError as exc:
        raise LLMException(
            message="LLM 응답의 emotion 값이 허용 범위를 벗어났습니다.",
            data={"emotion": raw_emotion, "allowed": [emotion.value for emotion in Emotion]},
        ) from exc


def _read_animation(source: dict[str, Any]) -> Animation:
    raw_animation = _read_required_string(source, "animation")
    try:
        return Animation(raw_animation)
    except ValueError as exc:
        raise LLMException(
            message="LLM 응답의 animation 값이 허용 범위를 벗어났습니다.",
            data={"animation": raw_animation, "allowed": [animation.value for animation in Animation]},
        ) from exc
