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

# ── emotion_analyzer ─────────────────────────────────────────────────
from app.domains.report_service.constants import EMOTION_LABELS as _EMOTION_LABELS

_labels_line = ", ".join(_EMOTION_LABELS)
_scores_json_lines = ",\n".join(f'    "{label}": 0.0' for label in _EMOTION_LABELS)

EMOTION_ANALYSIS_PROMPT = (
    "Below is the full conversation between the AI companion and the child.\n"
    "Analyze the child's emotional state based on the overall flow and context of the conversation.\n\n"

    "## Notes\n"
    "- Short responses like 'yes' or 'no' should be interpreted in context of the preceding conversation.\n"
    "  Example: If the AI asked 'Were you scared?' and the child said 'yes', interpret it as fear.\n"
    "- Use the AI's questions as well as the child's responses to understand emotional context.\n"
    "- Assess the overall emotional trend throughout the entire conversation.\n\n"

    "## Full Conversation\n"
    "{conversation_text}\n\n"

    "## Instructions\n"
    f"Score each of the following {len(_EMOTION_LABELS)} emotion labels from 0.0 to 1.0,\n"
    "and write a 2-3 sentence summary of the child's overall emotional state.\n\n"
    f"Emotion labels: {_labels_line}\n\n"

    "Output ONLY the JSON below. Do not include any other text.\n"
    "{{\n"
    "  \"emotion_scores\": {{\n"
    f"{_scores_json_lines}\n"
    "  }},\n"
    "  \"summary_comment\": \"Summary of the child's emotional state this week ...\"\n"
    "}}\n"
)
