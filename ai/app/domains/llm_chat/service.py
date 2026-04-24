import logging
import json
import time
from datetime import date
from typing import Dict, Any
from openai import AsyncOpenAI
from app.core.config import settings
from app.core.exceptions import LLMException

from app.domains.llm_chat.prompts import SYSTEM_CHAT_PROMPT
from app.domains.llm_chat.schemas import ChatRequest, ChatResponse, ChatData, Metrics, MemoryData, UsedHiddenPrompt, ResponseContent

logger = logging.getLogger(__name__)

# GMS API 설정을 사용하여 클라이언트 초기화
client = AsyncOpenAI(
    api_key=settings.gms_key,
    base_url=settings.gms_base_url
)

async def generate_child_friendly_reply(request: ChatRequest) -> ChatResponse:
    """
    사용자 프로필과 캐릭터 정보를 바탕으로 아이들을 위한 다정한 답변을 생성합니다.
    """
    start_time = time.time()
    
    # 히든 프롬프트 텍스트 구성
    hidden_prompts_text = ""
    if request.hidden_prompts:
        for hp in request.hidden_prompts:
            hidden_prompts_text += f"- ID {hp.hidden_prompt_id}: {hp.prompt}\n"
    else:
        hidden_prompts_text = "없음"

    # 과거 세션 요약 구성
    past_sessions_text = ""
    if request.past_sessions:
        for ps in request.past_sessions:
            past_sessions_text += f"- 세션 {ps.chat_session_id}: {ps.conversation_summary}\n"
    else:
        past_sessions_text = "없음"

    # 과거 메시지(유사 대화) 구성
    past_messages_text = ""
    if request.past_messages:
        for pm in request.past_messages:
            role = "아이" if pm.sender_type == "USER" else "나(시스템)"
            past_messages_text += f"- {role}: {pm.content} (유사도: {pm.similarity_score})\n"
    else:
        past_messages_text = "없음"

    # 부모 리포트 가이드 구성
    parent_reports_text = ""
    if request.parent_reports:
        for pr in request.parent_reports:
            parent_reports_text += f"- 발달 요약: {pr.development_summary}\n"
            parent_reports_text += f"- 훈육 권장: {pr.parenting_recommendation_summary}\n"
            for guide in pr.guides:
                parent_reports_text += f"  * 가이드({guide.category}): {guide.content}\n"
    else:
        parent_reports_text = "없음"

    # 시스템 프롬프트 채우기
    formatted_system_prompt = SYSTEM_CHAT_PROMPT.format(
        character_name=request.character.character_name,
        object_name=request.character.object_name,
        personality=request.character.personality.personality_name,
        speaking_style=request.character.speaking_style,
        profile_name=request.profile.name,
        birth_date=request.profile.birth_date,
        current_date=date.today().isoformat(),
        development_level=request.profile.development_level,
        hidden_prompts_text=hidden_prompts_text,
        past_sessions_text=past_sessions_text,
        past_messages_text=past_messages_text,
        parent_reports_text=parent_reports_text
    )

    # LLM 메시지 구성 (시스템 프롬프트 + 현재 세션 대화 내역 + 현재 입력)
    messages = [{"role": "system", "content": formatted_system_prompt}]
    
    # 이번 세션의 이전 대화들 추가
    for msg in request.current_session_messages:
        role = "user" if msg.sender_type == "USER" else "assistant"
        messages.append({"role": role, "content": msg.content})
    
    # 마지막 사용자 입력 추가
    messages.append({"role": "user", "content": request.user_input.text})

    try:
        response = await client.chat.completions.create(
            model=settings.gms_model,
            messages=messages,
            max_completion_tokens=4000
        )
        
        # 지연 시간 및 토큰 정보 계산
        end_time = time.time()
        latency_ms = int((end_time - start_time) * 1000)
        prompt_tokens = response.usage.prompt_tokens
        completion_tokens = response.usage.completion_tokens
        
        # LLM 응답 추출
        llm_content = response.choices[0].message.content
        if llm_content is None:
            llm_content = ""
        else:
            llm_content = llm_content.strip()

        if not llm_content:
            raise LLMException(
                message="LLM 응답이 비어있습니다. 프롬프트나 모델 설정을 확인해주세요.",
                data={"finish_reason": response.choices[0].finish_reason}
            )

        # JSON 형식만 추출
        import re
        llm_json = {}
        json_match = re.search(r'\{.*\}', llm_content, re.DOTALL)
        
        try:
            if json_match:
                llm_json = json.loads(json_match.group())
            else:
                llm_json = json.loads(llm_content)
        except json.JSONDecodeError as e:
            logger.error(f"JSON Decode Error: {str(e)} | Raw Content: {llm_content}")
            raise LLMException(
                message="LLM 응답을 JSON으로 파싱할 수 없습니다.",
                data={"raw_content": llm_content, "error": str(e)}
            )
        
        # used_hidden_prompts 매핑
        used_hidden_prompts = []
        for uhp in llm_json.get("used_hidden_prompts", []):
            used_hidden_prompts.append(UsedHiddenPrompt(
                hidden_prompt_id=uhp.get("hidden_prompt_id"),
                applied=uhp.get("applied", False),
                reason=uhp.get("reason", "")
            ))

        # 응답 구성
        chat_data = ChatData(
            memory=MemoryData(
                used_memories=[], # 현재는 빈 데이터
                used_hidden_prompts=used_hidden_prompts
            ),
            response=ResponseContent(
                text=llm_json["response"]["text"],
                display_text=llm_json["response"]["display_text"],
                tts_text=llm_json["response"]["tts_text"],
                emotion=llm_json["response"]["emotion"],
                animation=llm_json["response"]["animation"]
            ),
            metrics=Metrics(
                latency_ms=latency_ms,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
                model=settings.gms_model
            )
        )

        return ChatResponse(
            success=True,
            message="Conversation processed successfully",
            data=chat_data
        )

    except LLMException:
        # 커스텀 예외는 그대로 상위로 던짐 (전역 핸들러가 처리)
        raise
    except Exception as e:
        logger.exception(f"LLM Chat Service Error: {str(e)}")
        raise LLMException(
            message="알 수 없는 오류가 발생했습니다.",
            data={"detail": str(e)}
        )
