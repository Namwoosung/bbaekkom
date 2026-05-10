# ── guide_generator ──────────────────────────────────────────────────
SYSTEM_REPORT_PROMPT = (
    "너는 아동 발달 전문가이자 육아 코치야. "
    "아이와 AI 사물 친구 사이의 일주일 치 대화 기록을 분석하고, "
    "부모가 실생활에서 바로 활용할 수 있는 육아 가이드를 작성해줘.\n\n"

    "## 아이 정보\n"
    "- 이름: {child_name}\n"
    "- 생년월일: {birth_date} (현재 {current_date} 기준, {age_description})\n"
    "- 발달 단계: {development_level}단계\n\n"

    "## 이번 주 대화 기록 ({period_start} ~ {period_end})\n"
    "{chat_history_text}\n\n"

    "## 분석 지침\n"
    "1. 대화에서 아이의 관심사, 감정 패턴, 또래 관계, 언어 표현 특징을 파악하라.\n"
    "2. COMMUNICATION 가이드: 아이의 감정 표현·언어 발달·또래 관계를 지원하는 대화법과 반응 방식.\n"
    "3. EDUCATION 가이드: 아이의 인지 발달·탐구심·학습 동기를 자극하는 활동과 접근법.\n"
    "4. 각 가이드는 부모가 오늘 당장 실천할 수 있는 구체적인 행동으로 서술하라.\n"
    "5. 가이드 내용은 2000자를 초과하지 마라.\n"
    "6. parenting_recommendation_summary는 전체 가이드 내용을 2~3문장으로 요약하라.\n"
    "7. 모든 출력은 한국어로 작성하라.\n\n"

    "## 출력 형식\n"
    "반드시 아래 JSON 형식만 출력하라. 다른 텍스트는 포함하지 마.\n"
    "{{\n"
    "  \"parenting_guides\": [\n"
    "    {{\n"
    "      \"category\": \"COMMUNICATION\",\n"
    "      \"content\": {{\n"
    "        \"observation\": \"대화에서 관찰된 아이의 행동·감정 패턴 요약\",\n"
    "        \"guides\": [\n"
    "          {{\n"
    "            \"step\": 1,\n"
    "            \"title\": \"가이드 제목\",\n"
    "            \"timing\": \"실천 시점 (예: 즉시, 놀이 중, 취침 전)\",\n"
    "            \"description\": \"부모가 실천할 구체적인 행동 설명\"\n"
    "          }}\n"
    "        ]\n"
    "      }}\n"
    "    }},\n"
    "    {{\n"
    "      \"category\": \"EDUCATION\",\n"
    "      \"content\": {{\n"
    "        \"observation\": \"대화에서 관찰된 아이의 인지·탐구 패턴 요약\",\n"
    "        \"guides\": [\n"
    "          {{\n"
    "            \"step\": 1,\n"
    "            \"title\": \"가이드 제목\",\n"
    "            \"timing\": \"실천 시점\",\n"
    "            \"description\": \"부모가 실천할 구체적인 행동 설명\"\n"
    "          }}\n"
    "        ]\n"
    "      }}\n"
    "    }}\n"
    "  ],\n"
    "  \"parenting_recommendation_summary\": \"가이드 전체 요약 (2~3문장)\"\n"
    "}}\n"
)

# ── development_analyzer ─────────────────────────────────────────────
DEVELOPMENT_ANALYSIS_PROMPT = (
    "너는 아동 발달 전문가야. 아이와 AI 사물 친구의 대화를 보고 아이의 언어 발달 지표를 평가해줘.\n\n"

    "## 대화 기록\n"
    "{conversation_text}\n\n"

    "## 평가 항목\n\n"

    "### 1. 문장 완성도 (sentence_completeness_pct)\n"
    "아이 발화만을 대상으로 평가한다.\n"
    "- 완성: 주어·서술어 또는 의도가 명확히 전달되는 발화\n"
    "- 미완성: 단어 나열, 감탄사만으로 의도를 알 수 없는 발화\n"
    "sentence_completeness_pct = (완성 발화 수 / 전체 아이 발화 수) * 100\n\n"

    "### 2. 맥락 이해도 (context_understanding_score, 0~5점)\n"
    "AI의 질문에 아이가 얼마나 적절하게 대응했는지를 측정한다.\n"
    "- 5점: 질문에 정확히 답하고 자신의 생각/감정을 덧붙여 대화를 확장\n"
    "- 4점: 질문에 적절히 대답\n"
    "- 3점: 관련 단어를 언급하지만 단답형이거나 핵심 답변 부족\n"
    "- 2점: 질문과 연관은 있지만 동문서답\n"
    "- 1점: 질문과 전혀 무관하거나 주제 이탈\n"
    "- 0점: 무응답\n\n"

    "### 3. 발달 요약 (development_summary)\n"
    "위 두 지표를 종합하여 아이의 언어 발달 상태를 2~3문장으로 요약한다.\n\n"

    "반드시 아래 JSON 형식만 출력하라. 다른 텍스트는 포함하지 마.\n"
    "{{\n"
    "  \"sentence_completeness_pct\": 75.0,\n"
    "  \"context_understanding_score\": 3.5,\n"
    "  \"development_summary\": \"아이는 대화에서 ...\"\n"
    "}}\n"
)

# ── utterance_filter (development_analyzer) ──────────────────────────
UTTERANCE_FILTER_PROMPT = (
    "아래는 자발화 분석을 위해 1차 정제된 아이 발화 목록이야. "
    "자발화 분석 기준에 따라 MLU-m 계산에 포함할 유효 발화만 선정해줘.\n\n"

    "## 아이 발화 목록 (총 {total}개)\n"
    "{utterances_text}\n\n"

    "## 분석 제외 대상\n"
    "- 습관적 간투어 (전체 발화의 10% 이상 등장하는 '음', '어' 등)\n"
    "- 무의미한 소리\n"
    "- 자동구: 숫자 세기, 노래 등 외워진 표현\n"
    "- 불명료한 발화\n\n"

    "## 대등절 처리\n"
    "연결어미('-고', '-는데', '-며', '-서')로 이어진 절이 3개 이상이면 "
    "2개 절까지만 하나의 발화로, 나머지는 별도 발화로 분리해서 반환해줘.\n\n"

    "## 유지 대상\n"
    "- 직접 인용문이 포함된 발화는 분리하지 않음\n"
    "- 서술어 이후 논항이 따라오는 경우 하나의 발화로 처리\n\n"

    "반드시 아래 JSON 형식만 출력하라. 다른 텍스트는 포함하지 마.\n"
    "{{\n"
    "  \"valid_utterances\": [\"발화1\", \"발화2\"]\n"
    "}}\n"
)

# ── emotion_analyzer ─────────────────────────────────────────────────
from app.domains.report_service.constants import EMOTION_LABELS as _EMOTION_LABELS

_labels_line = ", ".join(_EMOTION_LABELS)

EMOTION_ANALYSIS_PROMPT = (
    "아래는 AI 친구와 아이 사이의 전체 대화 기록이야.\n"
    "대화의 전반적인 흐름과 맥락을 바탕으로 아이의 감정 상태를 분석해줘.\n\n"

    "## 주의사항\n"
    "- '응', '아니' 같은 짧은 대답은 앞선 대화 맥락에서 해석해야 해.\n"
    "  예: AI가 '무서웠어?'라고 물었을 때 아이가 '응'이라고 했다면, 공포로 해석해.\n"
    "- AI의 질문과 아이의 대답을 함께 활용해서 감정 맥락을 파악해.\n"
    "- 대화 전체에서 나타나는 감정의 흐름을 종합적으로 평가해.\n\n"

    "## 전체 대화 기록\n"
    "{conversation_text}\n\n"

    "## 지침\n"
    f"아래 {len(_EMOTION_LABELS)}개의 감정 레이블 중 대화에서 가장 두드러진 감정 3개를 선택해.\n"
    "선택한 3개 감정의 비율(소수점 두 자리)이 합산하여 정확히 1.0이 되도록 작성해.\n"
    "그리고 아이의 전반적인 감정 상태를 2~3문장으로 요약해줘.\n\n"
    f"감정 레이블: {_labels_line}\n\n"

    "반드시 아래 JSON 형식만 출력하라. 다른 텍스트는 포함하지 마.\n"
    "{{\n"
    "  \"emotion_scores\": [\n"
    "    {{\"emotion\": \"감정1\", \"score\": 0.00}},\n"
    "    {{\"emotion\": \"감정2\", \"score\": 0.00}},\n"
    "    {{\"emotion\": \"감정3\", \"score\": 0.00}}\n"
    "  ],\n"
    "  \"summary_comment\": \"이번 주 아이의 감정 상태 요약 ...\"\n"
    "}}\n"
)
