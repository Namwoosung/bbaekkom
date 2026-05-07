from datetime import date, datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field

# -- Request Schema --

class Category(str, Enum):
    COMMUNICATION = "COMMUNICATION"
    EDUCATION = "EDUCATION"


class CharacterInfo(BaseModel):
    character_id: int
    personality_name: str
    hidden_prompt: Optional[str] = None


class Message(BaseModel):
    chat_message_id: int
    sender_type: str
    content: str


class ChatSession(BaseModel):
    chat_session_id: int
    start_at: datetime
    end_at: Optional[datetime] = None
    character_info: CharacterInfo
    messages: List[Message] = []


class ReportRequest(BaseModel):
    profile_id: int
    name: str
    birth_date: date
    gender: str
    development_level: int
    chat_history: List[ChatSession] = []


# -- Response Schema --

# 키워드 빈도 분석
class KeywordData(BaseModel):
    keyword: str = Field(description="빈도 상위 키워드")
    frequency: int = Field(description="해당 키워드 등장 횟수")


class Keywords(BaseModel):
    total_words_spoken: int = Field(description="이번 주 아이의 총 발화 형태소 수")
    top_words: List[KeywordData] = Field(description="빈도 상위 키워드 목록 - 총 10개")


# 육아 가이드
class GuideStep(BaseModel):
    step: int = Field(description="가이드 단계 번호")
    title: str = Field(description="단계 제목")
    timing: str = Field(description="실천 시점 - 형식 고민중")
    description: str = Field(description="단계별 구체적인 실천 방법")


class GuideContent(BaseModel):
    observation: str = Field(description="아이 행동에 대한 관찰 내용")
    guides: List[GuideStep] = Field(description="단계별 실천 가이드 목록")


class ParentingGuide(BaseModel):
    category: Category = Field(description="가이드 카테고리 (COMMUNICATION / EDUCATION)")
    content: GuideContent = Field(description="관찰 내용 및 단계별 가이드")


class ParentingRecommendation(BaseModel):
    parenting_guides: List[ParentingGuide] = Field(
        default=[], description="카테고리별 육아 가이드 목록"
    )
    parenting_recommendation_summary: str = Field(
        description="육아 가이드 전체 요약"
    )


# 감정 상태
class EmotionScore(BaseModel):
    emotion_name: str = Field(description="감정 이름 (예: 호기심, 조심스러움)")
    score: float = Field(description="감정 강도 (0.0 ~ 1.0)")


class EmotionState(BaseModel):
    emotion_scores: List[EmotionScore] = Field(description="주요 감정별 점수 목록 - 가장 우세한 감정 3개에 대한 각각의 백분율")
    emotion_summary: str = Field(description="이번 주 감정 상태 요약")


# 언어 발달 지표
class DevelopmentStatus(BaseModel):
    mlu_score: float = Field(description="형태소 기준 평균 발화 길이 (MLU-m), Max 10.0. 10.0 이상은 10.0으로 저장되며 UI에서 '10.0+'로 표시")
    sentence_completeness_pct: Optional[float] = Field(default=None, description="완전한 문장 사용 비율 (%)")
    context_understanding_score: Optional[float] = Field(default=None, description="문맥 이해 점수 (0.0 ~ 5.0)")
    development_summary: Optional[str] = Field(default=None, description="이번 주 언어 발달 상태 요약")


# 평가용 메트릭 (최종 때 삭제 예정)
class ReportMetrics(BaseModel):
    latency_ms: int
    prompt_tokens: int
    completion_tokens: int
    model: str


# 최종 응답
class ReportResponse(BaseModel):
    profile_id: int = Field(description="아이 프로필 ID")
    keywords: Keywords = Field(description="이번 주 발화 키워드 빈도 분석 결과")
    parenting_recommendation: ParentingRecommendation = Field(description="카테고리별 육아 가이드")
    emotion_state: EmotionState = Field(description="이번 주 감정 상태 분석 결과")
    development_status: DevelopmentStatus = Field(description="언어 발달 지표")
    metrics: ReportMetrics = Field(description="응답 메트릭 (평가용, 최종 때 삭제 예정)")