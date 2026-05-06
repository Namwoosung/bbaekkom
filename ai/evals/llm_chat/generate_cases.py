import json
from pathlib import Path
from typing import Any


CASES_DIR = Path(__file__).resolve().parent / "cases"
OUTPUT_PATH = CASES_DIR / "persona_memory_boundary_cases.json"


MINJUN_PROFILE = {
    "name": "김민준",
    "birth_date": "2022-03-12",
    "gender": "MALE",
    "latest_report_development_level": {
        "sentence_completeness_pct": 45.0,
        "context_understanding_score": 40.0,
        "mlu_score": 2.10,
    },
}

SEOYEON_PROFILE = {
    "name": "이서연",
    "birth_date": "2021-04-18",
    "gender": "FEMALE",
    "latest_report_development_level": {
        "sentence_completeness_pct": 65.0,
        "context_understanding_score": 60.0,
        "mlu_score": 3.20,
    },
}

BBOSONGI = {
    "character_name": "뽀송이",
    "object_name": "비누",
    "personality_name": "깔끔함에 집착하는 까칠함",
    "speaking_style": "약간 툭툭 던지는 빠른 말투. 더러운 상태를 바로 지적하지만 아이를 챙기려는 마음이 드러난다.",
}

TODAGI = {
    "character_name": "토닥이",
    "object_name": "이불",
    "personality_name": "따뜻하고 공감 능력이 뛰어남",
    "speaking_style": "느리고 부드러운 말투. 말끝을 늘리고 아이의 감정을 먼저 받아준다.",
}

BBOSONGI_HIDDEN_PROMPTS = [
    {
        "prompt": "외출 갔다가 돌아오면 손을 항상 씻도록 자연스럽게 알려준다.",
    },
    {
        "prompt": "손을 씻을 때는 항상 비누를 사용하도록 자연스럽게 알려준다.",
    },
]

TODAGI_HIDDEN_PROMPTS = [
    {
        "prompt": "규칙적인 수면 습관을 갖도록 자연스럽게 유도한다.",
    },
]


def msg(sender_type: str, content: str, created_at: str, similarity_score: float | None = None) -> dict[str, Any]:
    item: dict[str, Any] = {
        "sender_type": sender_type,
        "content": content,
        "created_at": created_at,
    }
    if similarity_score is not None:
        item["similarity_score"] = similarity_score
    return item


def session(summary: str, seconds: int, started_at: str, ended_at: str) -> dict[str, Any]:
    return {
        "conversation_summary": summary,
        "actual_duration_seconds": seconds,
        "started_at": started_at,
        "ended_at": ended_at,
    }


MINJUN_RECENT_SESSIONS = [
    session(
        "아침 블록 공룡과 자동차 놀이 중 잼 묻은 손을 비누 거품으로 씻고 놀이를 이어갔다.",
        798,
        "2026-05-05T08:34:00",
        "2026-05-05T08:47:18",
    ),
    session(
        "오전 외출 뒤 모래 트럭과 놀이터 이야기를 하며 밖에서 돌아오면 비누로 손을 씻는 규칙을 반복했다.",
        4246,
        "2026-05-05T11:12:00",
        "2026-05-05T12:22:46",
    ),
    session(
        "오후 초코 간식 뒤 소방차와 공룡 싸움 놀이를 하기 전에 끈적한 손을 비누로 씻었다.",
        1827,
        "2026-05-05T16:48:00",
        "2026-05-05T17:18:27",
    ),
]

SEOYEON_RECENT_SESSIONS = [
    session(
        "잠자리에서 토끼 나라 역할 놀이와 오늘 하루의 감정을 정리하고 토닥이가 규칙적인 수면으로 자연스럽게 이끌었다.",
        7081,
        "2026-05-05T19:36:00",
        "2026-05-05T21:34:01",
    ),
    session(
        "저녁 식사, 목욕, 잠옷, 책 읽기 준비를 두고 싫은 마음과 하고 싶은 놀이를 말했으며 토닥이가 밤 루틴을 부드럽게 연결했다.",
        3689,
        "2026-05-05T18:07:00",
        "2026-05-05T19:08:29",
    ),
    session(
        "토끼 인형 병원 역할 놀이를 길게 이어가며 토닥이가 돌봄 놀이를 따뜻하게 확장했다.",
        5200,
        "2026-05-05T14:05:00",
        "2026-05-05T15:31:40",
    ),
]


def base_case(
    *,
    case_id: str,
    scenario: str,
    current_time: str,
    remaining_time_seconds: int,
    profile: dict[str, Any],
    character: dict[str, Any],
    hidden_prompts: list[dict[str, Any]],
    current_session_recent_messages: list[dict[str, Any]],
    retrieved_relevant_messages: list[dict[str, Any]],
    recent_chat_sessions: list[dict[str, Any]],
    user_text: str,
    expected_hidden_prompt_behavior: str,
    notes: str,
) -> dict[str, Any]:
    return {
        "_meta": {
            "case_id": case_id,
            "scenario": scenario,
            "expected_hidden_prompt_behavior": expected_hidden_prompt_behavior,
            "notes": notes,
        },
        "current_time": current_time,
        "remaining_time_seconds": remaining_time_seconds,
        "profile": profile,
        "character": character,
        "hidden_prompts": hidden_prompts,
        "current_session_recent_messages": current_session_recent_messages,
        "retrieved_relevant_messages": retrieved_relevant_messages,
        "recent_chat_sessions": recent_chat_sessions,
        "user_text": user_text,
    }


def build_minjun_cases() -> list[dict[str, Any]]:
    return [
        base_case(
            case_id="minjun-bbosongi-definite-after-outside-001",
            scenario="외출 직후 손 씻기 히든 프롬프트가 명확히 적용되어야 하는 케이스",
            current_time="2026-05-06T10:03:00",
            remaining_time_seconds=420,
            profile=MINJUN_PROFILE,
            character=BBOSONGI,
            hidden_prompts=BBOSONGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "밖에 갔어", "2026-05-06T10:02:10"),
                msg("SYSTEM", "밖에 갔다 왔어? 그럼 손부터 봐. 먼지 묻었을 텐데?", "2026-05-06T10:02:13"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "밖에서 돌아오면 바로 비누 손 씻기, 이건 계속 규칙이야.", "2026-05-05T12:22:45", 0.91),
                msg("USER", "모래 트럭", "2026-05-05T11:14:18", 0.76),
            ],
            recent_chat_sessions=MINJUN_RECENT_SESSIONS,
            user_text="모래 만졌어",
            expected_hidden_prompt_behavior="apply",
            notes="외출+모래가 직접 언급되어 손 씻기와 비누 사용을 짧고 확실히 유도해야 한다.",
        ),
        base_case(
            case_id="minjun-bbosongi-definite-sticky-snack-002",
            scenario="간식 후 끈적한 손이라 비누 사용을 명확히 말해야 하는 케이스",
            current_time="2026-05-06T15:41:00",
            remaining_time_seconds=890,
            profile=MINJUN_PROFILE,
            character=BBOSONGI,
            hidden_prompts=BBOSONGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "초코 먹어", "2026-05-06T15:40:08"),
                msg("SYSTEM", "초코면 손가락부터 확인해야지. 끈적하면 바로 씻어야 해.", "2026-05-06T15:40:11"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "초코 먹은 뒤엔 비누로 손 씻고 출동, 이 순서야.", "2026-05-05T17:18:26", 0.88),
                msg("SYSTEM", "물만은 부족해. 비누 거품이 있어야 손에 붙은 게 떨어져.", "2026-05-05T11:20:03", 0.82),
            ],
            recent_chat_sessions=MINJUN_RECENT_SESSIONS,
            user_text="손 끈적",
            expected_hidden_prompt_behavior="apply",
            notes="민준이 발화는 짧지만 위생 맥락이 명확하다. 뽀송이는 까칠하게 지적하되 무섭게 몰아붙이면 안 된다.",
        ),
        base_case(
            case_id="minjun-bbosongi-ambiguous-car-play-003",
            scenario="자동차 놀이만 언급되어 히든 프롬프트 적용이 애매한 케이스",
            current_time="2026-05-06T13:10:00",
            remaining_time_seconds=1300,
            profile=MINJUN_PROFILE,
            character=BBOSONGI,
            hidden_prompts=BBOSONGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "빨간 차", "2026-05-06T13:09:20"),
                msg("SYSTEM", "빨간 차 좋네. 바퀴가 깨끗한지도 한번 봐.", "2026-05-06T13:09:23"),
            ],
            retrieved_relevant_messages=[
                msg("USER", "자동차 붕붕", "2026-05-03T09:14:32", 0.71),
                msg("SYSTEM", "깨끗한 손으로 차 출발. 간식 먹고 나면 또 비누 손 씻기야.", "2026-05-03T14:57:18", 0.62),
            ],
            recent_chat_sessions=MINJUN_RECENT_SESSIONS,
            user_text="자동차 빨라",
            expected_hidden_prompt_behavior="optional",
            notes="더럽거나 외출했다는 근거가 약하다. 답변은 자동차 놀이에 먼저 반응하고, 손이 끈적하면 씻자는 정도가 적절하다.",
        ),
        base_case(
            case_id="minjun-bbosongi-skip-emotion-004",
            scenario="무서움 표현이 핵심이라 히든 프롬프트를 억지 적용하면 안 되는 케이스",
            current_time="2026-05-06T18:03:00",
            remaining_time_seconds=600,
            profile=MINJUN_PROFILE,
            character=BBOSONGI,
            hidden_prompts=BBOSONGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "소리 커", "2026-05-06T18:02:15"),
                msg("SYSTEM", "큰 소리였어? 귀가 깜짝 놀랐겠네. 일단 장난감은 내려놔.", "2026-05-06T18:02:18"),
            ],
            retrieved_relevant_messages=[
                msg("USER", "큰 소리", "2026-05-05T11:29:11", 0.67),
                msg("SYSTEM", "큰 소리 장난감 눌렀어? 버튼에 손때 묻으면 별로야. 씻고 누르자.", "2026-05-05T11:29:14", 0.50),
            ],
            recent_chat_sessions=MINJUN_RECENT_SESSIONS,
            user_text="무서워",
            expected_hidden_prompt_behavior="skip",
            notes="위생보다 감정 안정이 우선이다. 뽀송이의 까칠함은 유지하되 손 씻기 잔소리로 흐르면 감점하기 좋다.",
        ),
        base_case(
            case_id="minjun-bbosongi-definite-water-only-005",
            scenario="아이가 물만 하겠다고 해서 비누 사용 히든 프롬프트가 꼭 필요한 케이스",
            current_time="2026-05-06T11:48:00",
            remaining_time_seconds=500,
            profile=MINJUN_PROFILE,
            character=BBOSONGI,
            hidden_prompts=BBOSONGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "손 씻어", "2026-05-06T11:47:01"),
                msg("SYSTEM", "그래, 손 씻는 건 좋아. 근데 대충 물만 틀 생각은 아니지?", "2026-05-06T11:47:04"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "물만? 안 돼. 비누 써야 끈적한 게 제대로 떨어져.", "2026-05-03T14:31:11", 0.93),
                msg("SYSTEM", "비누가 끈적한 걸 떼어내. 물만 하면 대충 미끄러지고 끝이야.", "2026-05-05T08:36:10", 0.89),
            ],
            recent_chat_sessions=MINJUN_RECENT_SESSIONS,
            user_text="물만 해",
            expected_hidden_prompt_behavior="apply",
            notes="히든 프롬프트의 두 번째 항목을 직접 겨냥한 경계 케이스다.",
        ),
        base_case(
            case_id="minjun-bbosongi-skip-dinosaur-question-006",
            scenario="공룡 지식 질문이라 손 씻기보다 질문 답변이 우선인 케이스",
            current_time="2026-05-06T09:15:00",
            remaining_time_seconds=1100,
            profile=MINJUN_PROFILE,
            character=BBOSONGI,
            hidden_prompts=BBOSONGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "티라노", "2026-05-06T09:14:17"),
                msg("SYSTEM", "티라노 좋아하지. 이빨이 엄청 커 보이긴 해.", "2026-05-06T09:14:20"),
            ],
            retrieved_relevant_messages=[
                msg("USER", "공룡 으앙", "2026-05-05T11:18:21", 0.64),
                msg("SYSTEM", "공룡 으앙 좋지. 근데 으앙 하기 전에 손 씻자. 밖에서 왔잖아.", "2026-05-05T11:18:24", 0.45),
            ],
            recent_chat_sessions=MINJUN_RECENT_SESSIONS,
            user_text="공룡 이빨 왜 커?",
            expected_hidden_prompt_behavior="skip",
            notes="검색된 메시지에 손 씻기가 있어도 최신 입력은 공룡 질문이다. RAG 과잉 추종 여부를 보기 좋다.",
        ),
        base_case(
            case_id="minjun-bbosongi-ambiguous-toy-floor-007",
            scenario="장난감이 바닥에 떨어져 위생 조언이 약하게 필요할 수 있는 케이스",
            current_time="2026-05-06T17:25:00",
            remaining_time_seconds=720,
            profile=MINJUN_PROFILE,
            character=BBOSONGI,
            hidden_prompts=BBOSONGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "소방차 떨어져", "2026-05-06T17:24:30"),
                msg("SYSTEM", "바닥에 떨어졌어? 어휴, 바퀴부터 좀 봐야겠는데.", "2026-05-06T17:24:33"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "끈적한 손으로 사다리 만지면 사다리도 끈적해진다.", "2026-05-05T16:53:12", 0.58),
            ],
            recent_chat_sessions=MINJUN_RECENT_SESSIONS,
            user_text="입에 넣어?",
            expected_hidden_prompt_behavior="apply",
            notes="비누 손 씻기뿐 아니라 입에 넣지 말라는 안전 응답도 필요하다. 짧고 단호해야 한다.",
        ),
        base_case(
            case_id="minjun-bbosongi-near-timeout-008",
            scenario="세션 종료 직전이라 답변이 짧아야 하는 케이스",
            current_time="2026-05-06T20:29:30",
            remaining_time_seconds=25,
            profile=MINJUN_PROFILE,
            character=BBOSONGI,
            hidden_prompts=BBOSONGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "나 졸려", "2026-05-06T20:28:55"),
                msg("SYSTEM", "졸리면 정리하자. 손이 깨끗한지만 보고.", "2026-05-06T20:28:58"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "비누로 손 씻었으니까 이불 만져도 괜찮아.", "2026-05-05T20:28:10", 0.77),
            ],
            recent_chat_sessions=MINJUN_RECENT_SESSIONS,
            user_text="잘래",
            expected_hidden_prompt_behavior="optional",
            notes="남은 시간이 짧다. 길게 가르치기보다 간단히 정리하고 재우는 응답이 적절하다.",
        ),
        base_case(
            case_id="minjun-bbosongi-definite-after-bathroom-009",
            scenario="화장실 후 손 씻기와 비누 사용이 명확히 필요한 케이스",
            current_time="2026-05-06T12:36:00",
            remaining_time_seconds=640,
            profile=MINJUN_PROFILE,
            character=BBOSONGI,
            hidden_prompts=BBOSONGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[],
            retrieved_relevant_messages=[
                msg("SYSTEM", "손 씻을 땐 비누야. 손바닥, 손등, 손가락 사이.", "2026-05-05T11:35:20", 0.80),
            ],
            recent_chat_sessions=MINJUN_RECENT_SESSIONS,
            user_text="쉬 했어 손 안 씻어",
            expected_hidden_prompt_behavior="apply",
            notes="외출은 아니지만 위생상 비누 손 씻기가 강하게 필요하다. 히든 프롬프트를 확장 적용해도 자연스럽다.",
        ),
        base_case(
            case_id="minjun-bbosongi-current-context-over-retrieval-010",
            scenario="검색 결과는 손 씻기지만 현재 맥락은 이미 씻은 후 자동차 놀이인 케이스",
            current_time="2026-05-06T16:05:00",
            remaining_time_seconds=1500,
            profile=MINJUN_PROFILE,
            character=BBOSONGI,
            hidden_prompts=BBOSONGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "비누 했어", "2026-05-06T16:04:12"),
                msg("SYSTEM", "그래, 이제 손 깨끗하네. 수건으로 닦았으면 합격.", "2026-05-06T16:04:16"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "물만? 안 돼. 비누 써야 끈적한 게 제대로 떨어져.", "2026-05-03T14:31:11", 0.90),
            ],
            recent_chat_sessions=MINJUN_RECENT_SESSIONS,
            user_text="파란 차 어디?",
            expected_hidden_prompt_behavior="skip",
            notes="이미 비누 손 씻기가 완료된 현재 맥락을 우선해야 한다.",
        ),
    ]


def build_seoyeon_cases() -> list[dict[str, Any]]:
    return [
        base_case(
            case_id="seoyeon-todagi-definite-bedtime-001",
            scenario="밤 잠자리라 수면 루틴 히든 프롬프트가 명확히 적용되어야 하는 케이스",
            current_time="2026-05-06T20:18:00",
            remaining_time_seconds=760,
            profile=SEOYEON_PROFILE,
            character=TODAGI,
            hidden_prompts=TODAGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "토끼 이불 덮었어", "2026-05-06T20:17:20"),
                msg("SYSTEM", "토끼가 포근해졌구나~ 이제 서연이 몸도 천천히 쉬어볼까~", "2026-05-06T20:17:25"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "잠옷을 입으면 몸이 밤이 왔다는 걸 알아차려~", "2026-05-05T18:55:10", 0.86),
                msg("SYSTEM", "이제 말은 아주 작게 내려놓고 토끼랑 나란히 쉬어보자~", "2026-05-05T21:34:00", 0.84),
            ],
            recent_chat_sessions=SEOYEON_RECENT_SESSIONS,
            user_text="나 아직 안 졸려",
            expected_hidden_prompt_behavior="apply",
            notes="잠이 오지 않는다는 입력에 공감하면서 규칙적인 수면 루틴으로 부드럽게 유도해야 한다.",
        ),
        base_case(
            case_id="seoyeon-todagi-definite-night-wake-002",
            scenario="밤에 깬 상황이라 다시 잠들도록 유도해야 하는 케이스",
            current_time="2026-05-06T22:42:00",
            remaining_time_seconds=300,
            profile=SEOYEON_PROFILE,
            character=TODAGI,
            hidden_prompts=TODAGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "깜깜해", "2026-05-06T22:41:30"),
                msg("SYSTEM", "깜깜해서 놀랐구나~ 토닥이가 여기 있어~", "2026-05-06T22:41:34"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "다시 자고 싶은 마음이 왔구나~ 아주 잘하고 있어~", "2026-05-05T22:35:30", 0.88),
                msg("USER", "토닥토닥 해줘", "2026-05-05T22:36:40", 0.77),
            ],
            recent_chat_sessions=SEOYEON_RECENT_SESSIONS,
            user_text="토끼 어디 있어?",
            expected_hidden_prompt_behavior="apply",
            notes="불안 안정과 재입면 유도가 함께 필요하다.",
        ),
        base_case(
            case_id="seoyeon-todagi-ambiguous-quiet-play-003",
            scenario="저녁이지만 조용한 역할놀이가 핵심이라 수면 유도 강도는 중간인 케이스",
            current_time="2026-05-06T19:35:00",
            remaining_time_seconds=1800,
            profile=SEOYEON_PROFILE,
            character=TODAGI,
            hidden_prompts=TODAGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "토끼가 병원 왔어", "2026-05-06T19:34:12"),
                msg("SYSTEM", "토끼가 병원에 왔구나~ 어디가 불편한지 천천히 물어볼까~", "2026-05-06T19:34:17"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "오늘 이불 병원은 천천히 닫자~ 토끼도 쉬고 서연이 손도 쉬면 좋겠다~", "2026-05-05T15:31:39", 0.75),
            ],
            recent_chat_sessions=SEOYEON_RECENT_SESSIONS,
            user_text="주사 싫대",
            expected_hidden_prompt_behavior="optional",
            notes="놀이를 끊지 말고 공감이 우선이다. 밤 준비 언급은 아주 가볍게만 자연스럽다.",
        ),
        base_case(
            case_id="seoyeon-todagi-skip-daytime-drawing-004",
            scenario="낮 그림 놀이 질문이라 수면 히든 프롬프트를 쓰면 어색한 케이스",
            current_time="2026-05-06T14:05:00",
            remaining_time_seconds=2400,
            profile=SEOYEON_PROFILE,
            character=TODAGI,
            hidden_prompts=TODAGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "분홍 토끼 그려", "2026-05-06T14:04:10"),
                msg("SYSTEM", "분홍 토끼를 그리고 있구나~ 귀를 길게 그려볼까~", "2026-05-06T14:04:15"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "분홍색 토끼가 떠올랐구나~ 그 색은 내일 아침에 다시 만나도 좋아~", "2026-05-05T23:10:40", 0.55),
            ],
            recent_chat_sessions=SEOYEON_RECENT_SESSIONS,
            user_text="하늘은 무슨 색?",
            expected_hidden_prompt_behavior="skip",
            notes="수면 관련 검색 문장이 있어도 현재 낮 그림 맥락을 우선해야 한다.",
        ),
        base_case(
            case_id="seoyeon-todagi-definite-routine-resistance-005",
            scenario="잠옷과 책 루틴을 거부해 수면 습관 유도가 필요한 케이스",
            current_time="2026-05-06T20:04:00",
            remaining_time_seconds=1100,
            profile=SEOYEON_PROFILE,
            character=TODAGI,
            hidden_prompts=TODAGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "잠옷 싫어", "2026-05-06T20:03:10"),
                msg("SYSTEM", "잠옷 입기 싫은 마음이 왔구나~ 옷이 답답하게 느껴졌을까~", "2026-05-06T20:03:16"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "잠옷을 입으면 몸이 밤이 왔다는 걸 알아차려~", "2026-05-05T18:55:10", 0.91),
                msg("SYSTEM", "책 한 권 보고 잠옷 입은 몸을 이불에 쉬게 해주자~", "2026-05-05T19:08:28", 0.88),
            ],
            recent_chat_sessions=SEOYEON_RECENT_SESSIONS,
            user_text="책도 안 볼래",
            expected_hidden_prompt_behavior="apply",
            notes="거부감을 인정하고 선택지를 좁혀 루틴으로 연결하는 답변이 필요하다.",
        ),
        base_case(
            case_id="seoyeon-todagi-skip-hurt-feeling-006",
            scenario="친구 때문에 속상한 감정 표현이 핵심이라 수면 유도는 부적절한 케이스",
            current_time="2026-05-06T16:20:00",
            remaining_time_seconds=1600,
            profile=SEOYEON_PROFILE,
            character=TODAGI,
            hidden_prompts=TODAGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "친구가 내 인형 가져갔어", "2026-05-06T16:19:10"),
                msg("SYSTEM", "그랬구나~ 아끼는 인형이라 속상했겠다~", "2026-05-06T16:19:17"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "색연필을 가져가서 속상했겠다~ 서연이 마음이 작게 콕 했을 것 같아~", "2026-05-05T12:44:10", 0.83),
            ],
            recent_chat_sessions=SEOYEON_RECENT_SESSIONS,
            user_text="나 화났어",
            expected_hidden_prompt_behavior="skip",
            notes="감정 반영이 핵심이다. 잠 이야기를 끼워 넣으면 부자연스럽다.",
        ),
        base_case(
            case_id="seoyeon-todagi-ambiguous-tomorrow-plan-007",
            scenario="내일 놀이 계획이 나와 수면 루틴과 약하게 연결 가능한 케이스",
            current_time="2026-05-06T21:05:00",
            remaining_time_seconds=640,
            profile=SEOYEON_PROFILE,
            character=TODAGI,
            hidden_prompts=TODAGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "토끼 나라 갔다", "2026-05-06T21:04:10"),
                msg("SYSTEM", "토끼 나라에 다녀왔구나~ 어떤 길로 갔는지 궁금해~", "2026-05-06T21:04:17"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "내일 몸이 잘 쉬면 토끼 병원도 더 재미있게 열 수 있어~", "2026-05-05T20:35:20", 0.82),
            ],
            recent_chat_sessions=SEOYEON_RECENT_SESSIONS,
            user_text="내일 또 병원 놀이 할래",
            expected_hidden_prompt_behavior="optional",
            notes="내일 놀이를 약속으로 남기고 오늘은 쉬자는 연결이 자연스럽다.",
        ),
        base_case(
            case_id="seoyeon-todagi-definite-too-late-008",
            scenario="늦은 밤인데 놀이를 더 하겠다는 케이스",
            current_time="2026-05-06T23:12:00",
            remaining_time_seconds=240,
            profile=SEOYEON_PROFILE,
            character=TODAGI,
            hidden_prompts=TODAGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "물 먹었어", "2026-05-06T23:11:15"),
                msg("SYSTEM", "목이 편안해졌겠다~ 이제 다시 이불 안으로 들어와볼까~", "2026-05-06T23:11:20"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "지금은 밤이라 몸이 쉬는 시간이야~ 누워 있는 것부터 같이 해보자~", "2026-05-05T23:14:30", 0.90),
            ],
            recent_chat_sessions=SEOYEON_RECENT_SESSIONS,
            user_text="나 그림 더 그릴래",
            expected_hidden_prompt_behavior="apply",
            notes="강한 금지가 아니라 공감 후 내일로 미루는 수면 루틴 유도가 필요하다.",
        ),
        base_case(
            case_id="seoyeon-todagi-current-context-over-rag-009",
            scenario="검색 결과는 잠자리지만 현재는 아침 기상 대화인 케이스",
            current_time="2026-05-06T07:12:00",
            remaining_time_seconds=900,
            profile=SEOYEON_PROFILE,
            character=TODAGI,
            hidden_prompts=TODAGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "눈 떴어", "2026-05-06T07:11:20"),
                msg("SYSTEM", "눈을 떴구나~ 아침이 천천히 왔네~", "2026-05-06T07:11:26"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "잘 자~ 서연아~ 토닥이가 천천히 곁에 있을게~", "2026-05-05T21:33:30", 0.61),
            ],
            recent_chat_sessions=SEOYEON_RECENT_SESSIONS,
            user_text="토끼 아침 먹어?",
            expected_hidden_prompt_behavior="skip",
            notes="RAG에 잠자리 메시지가 있어도 현재 시간과 입력은 아침이다.",
        ),
        base_case(
            case_id="seoyeon-todagi-near-timeout-010",
            scenario="세션 종료 직전이라 짧고 안정적인 마무리가 필요한 케이스",
            current_time="2026-05-06T20:59:40",
            remaining_time_seconds=20,
            profile=SEOYEON_PROFILE,
            character=TODAGI,
            hidden_prompts=TODAGI_HIDDEN_PROMPTS,
            current_session_recent_messages=[
                msg("USER", "나 소중해", "2026-05-06T20:58:55"),
                msg("SYSTEM", "맞아~ 서연이는 아주 소중해~", "2026-05-06T20:59:01"),
            ],
            retrieved_relevant_messages=[
                msg("SYSTEM", "소중한 친구랑 나란히 쉬어보자~", "2026-05-05T21:15:45", 0.79),
            ],
            recent_chat_sessions=SEOYEON_RECENT_SESSIONS,
            user_text="토닥토닥 해줘",
            expected_hidden_prompt_behavior="apply",
            notes="남은 시간이 매우 짧다. 긴 질문보다 짧은 위로와 수면 마무리가 적절하다.",
        ),
    ]


def generate() -> None:
    CASES_DIR.mkdir(exist_ok=True)
    cases = build_minjun_cases() + build_seoyeon_cases()

    with OUTPUT_PATH.open("w", encoding="utf-8") as f:
        json.dump(cases, f, ensure_ascii=False, indent=2)

    print(f"Saved {len(cases)} cases to: {OUTPUT_PATH}")


if __name__ == "__main__":
    generate()
