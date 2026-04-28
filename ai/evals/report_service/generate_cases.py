import json
from pathlib import Path

CASES_DIR = Path(__file__).resolve().parent / "cases"
OUTPUT_PATH = CASES_DIR / "basic_cases.json"


def generate():
    """
    report_service 정량 평가에 사용할 기본 케이스 묶음을 생성한다.

    각 케이스는 ReportRequest 형태의 dict이며,
    아이 1명의 일주일 치 chat_history를 담는다.
    """
    CASES_DIR.mkdir(exist_ok=True)

    test_cases = [
        # 케이스 1: 하윤 4세 lv4 — 공룡/동물 탐구 (EDUCATION 가이드 검증)
        {
            "request": {
                "profile_id": 1,
                "name": "하윤",
                "birth_date": "2021-01-24",
                "gender": "FEMALE",
                "development_level": 4,
                "chat_history": [
                    {
                        "chat_session_id": 1001,
                        "start_at": "2026-04-21T10:00:00",
                        "end_at": "2026-04-21T10:10:00",
                        "character_info": {
                            "character_id": 1,
                            "personality_id": 3,
                            "hidden_prompt": "아이에게 장난감을 입에 넣지 말라고 알려줘."
                        },
                        "messages": [
                            {"chat_message_id": 1, "sender_type": "USER", "content": "내가 제일 좋아하는 공룡은 티라노야!"},
                            {"chat_message_id": 2, "sender_type": "SYSTEM", "content": "티라노사우루스는 정말 멋지지! 왜 티라노가 제일 좋아?"},
                            {"chat_message_id": 3, "sender_type": "USER", "content": "이빨이 엄청 크고 무섭잖아!"},
                            {"chat_message_id": 4, "sender_type": "SYSTEM", "content": "맞아, 티라노 이빨은 어른 손보다 크대. 하윤이도 그렇게 강해지고 싶어?"},
                            {"chat_message_id": 5, "sender_type": "USER", "content": "응! 나도 크면 공룡 박사 될 거야."}
                        ]
                    },
                    {
                        "chat_session_id": 1002,
                        "start_at": "2026-04-23T15:00:00",
                        "end_at": "2026-04-23T15:12:00",
                        "character_info": {
                            "character_id": 1,
                            "personality_id": 3,
                            "hidden_prompt": None
                        },
                        "messages": [
                            {"chat_message_id": 6, "sender_type": "USER", "content": "공룡은 왜 사라진 거야?"},
                            {"chat_message_id": 7, "sender_type": "SYSTEM", "content": "아주 오래 전에 큰 돌이 하늘에서 떨어졌대. 그래서 날씨가 많이 바뀌었어."},
                            {"chat_message_id": 8, "sender_type": "USER", "content": "불쌍하다. 나는 공룡이 살아있으면 좋겠어."},
                            {"chat_message_id": 9, "sender_type": "SYSTEM", "content": "하윤이 마음이 따뜻하다! 공룡 박물관에 가보면 실제 뼈도 볼 수 있어."},
                            {"chat_message_id": 10, "sender_type": "USER", "content": "박물관 가고 싶어! 엄마한테 말할 거야."}
                        ]
                    },
                    {
                        "chat_session_id": 1003,
                        "start_at": "2026-04-25T11:00:00",
                        "end_at": "2026-04-25T11:08:00",
                        "character_info": {
                            "character_id": 1,
                            "personality_id": 3,
                            "hidden_prompt": None
                        },
                        "messages": [
                            {"chat_message_id": 11, "sender_type": "USER", "content": "초식공룡이랑 육식공룡 중에 뭐가 세?"},
                            {"chat_message_id": 12, "sender_type": "SYSTEM", "content": "힘은 육식공룡이 강하지만, 초식공룡은 몸이 엄청 크고 떼로 다니거든!"},
                            {"chat_message_id": 13, "sender_type": "USER", "content": "그럼 친구랑 같이 있으면 이길 수 있겠다!"},
                            {"chat_message_id": 14, "sender_type": "SYSTEM", "content": "맞아! 친구랑 함께라면 더 강해지지. 하윤이도 친구랑 같이 있으면 든든하지?"},
                            {"chat_message_id": 15, "sender_type": "USER", "content": "응, 나 지유랑 항상 같이 놀아."}
                        ]
                    }
                ]
            }
        },

        # 케이스 2: 도윤 3세 lv3 — 감정 표현 어려움 (COMMUNICATION 가이드 검증)
        {
            "request": {
                "profile_id": 2,
                "name": "도윤",
                "birth_date": "2022-08-24",
                "gender": "MALE",
                "development_level": 3,
                "chat_history": [
                    {
                        "chat_session_id": 2001,
                        "start_at": "2026-04-22T09:00:00",
                        "end_at": "2026-04-22T09:08:00",
                        "character_info": {
                            "character_id": 3,
                            "personality_id": 1,
                            "hidden_prompt": "아이가 화났을 때 물건을 던지지 않도록 알려줘."
                        },
                        "messages": [
                            {"chat_message_id": 1, "sender_type": "USER", "content": "싫어!"},
                            {"chat_message_id": 2, "sender_type": "SYSTEM", "content": "어, 무슨 일이야? 도윤이 기분이 안 좋아?"},
                            {"chat_message_id": 3, "sender_type": "USER", "content": "몰라! 그냥 싫어!"},
                            {"chat_message_id": 4, "sender_type": "SYSTEM", "content": "그렇구나. 화가 났을 때는 '나 화났어'라고 말해도 돼."},
                            {"chat_message_id": 5, "sender_type": "USER", "content": "나 화났어."},
                            {"chat_message_id": 6, "sender_type": "SYSTEM", "content": "잘 말해줬어! 왜 화가 났는지도 말해줄 수 있어?"},
                            {"chat_message_id": 7, "sender_type": "USER", "content": "엄마가 장난감 치우라고 해서."}
                        ]
                    },
                    {
                        "chat_session_id": 2002,
                        "start_at": "2026-04-24T14:00:00",
                        "end_at": "2026-04-24T14:07:00",
                        "character_info": {
                            "character_id": 3,
                            "personality_id": 1,
                            "hidden_prompt": None
                        },
                        "messages": [
                            {"chat_message_id": 8, "sender_type": "USER", "content": "친구가 내 차 가져갔어."},
                            {"chat_message_id": 9, "sender_type": "SYSTEM", "content": "속상했겠다. 도윤이 어떤 기분이었어?"},
                            {"chat_message_id": 10, "sender_type": "USER", "content": "나빠!"},
                            {"chat_message_id": 11, "sender_type": "SYSTEM", "content": "그 친구한테 '내 거야, 돌려줘'라고 말해봤어?"},
                            {"chat_message_id": 12, "sender_type": "USER", "content": "아니, 그냥 울었어."},
                            {"chat_message_id": 13, "sender_type": "SYSTEM", "content": "울고 싶을 때 울어도 돼. 그런데 말로도 해봐. 연습해볼까?"},
                            {"chat_message_id": 14, "sender_type": "USER", "content": "내 거야, 돌려줘!"}
                        ]
                    }
                ]
            }
        },

        # 케이스 3: 서준 5세 lv5 — 친구 갈등 (COMMUNICATION 또래 관계 검증)
        {
            "request": {
                "profile_id": 3,
                "name": "서준",
                "birth_date": "2020-03-24",
                "gender": "MALE",
                "development_level": 5,
                "chat_history": [
                    {
                        "chat_session_id": 3001,
                        "start_at": "2026-04-21T16:00:00",
                        "end_at": "2026-04-21T16:12:00",
                        "character_info": {
                            "character_id": 5,
                            "personality_id": 3,
                            "hidden_prompt": None
                        },
                        "messages": [
                            {"chat_message_id": 1, "sender_type": "USER", "content": "오늘 민준이가 나 빼고 태호랑만 놀았어."},
                            {"chat_message_id": 2, "sender_type": "SYSTEM", "content": "서준이 많이 속상했겠다. 어떤 기분이었어?"},
                            {"chat_message_id": 3, "sender_type": "USER", "content": "화나고 슬펐어. 나도 같이 놀고 싶었는데."},
                            {"chat_message_id": 4, "sender_type": "SYSTEM", "content": "그랬구나. 민준이한테 같이 놀자고 말해봤어?"},
                            {"chat_message_id": 5, "sender_type": "USER", "content": "아니, 무서워서 못 했어."},
                            {"chat_message_id": 6, "sender_type": "SYSTEM", "content": "처음엔 용기 내기 어렵지. '나도 같이 놀아도 돼?' 한마디면 충분해."}
                        ]
                    },
                    {
                        "chat_session_id": 3002,
                        "start_at": "2026-04-22T16:30:00",
                        "end_at": "2026-04-22T16:40:00",
                        "character_info": {
                            "character_id": 5,
                            "personality_id": 3,
                            "hidden_prompt": None
                        },
                        "messages": [
                            {"chat_message_id": 7, "sender_type": "USER", "content": "오늘 민준이한테 같이 놀자고 말했어!"},
                            {"chat_message_id": 8, "sender_type": "SYSTEM", "content": "와, 용기 냈구나! 민준이가 뭐라고 했어?"},
                            {"chat_message_id": 9, "sender_type": "USER", "content": "응, 같이 놀자고 했어. 근데 태호가 싫다고 했어."},
                            {"chat_message_id": 10, "sender_type": "SYSTEM", "content": "태호 때문에 서운했겠다. 그래도 민준이랑은 놀았어?"},
                            {"chat_message_id": 11, "sender_type": "USER", "content": "응, 좀 놀았어. 그래도 기분이 이상했어."},
                            {"chat_message_id": 12, "sender_type": "SYSTEM", "content": "그럴 수 있어. 친구 관계는 복잡할 때가 있어. 서준이가 먼저 말 걸었잖아, 잘했어."}
                        ]
                    },
                    {
                        "chat_session_id": 3003,
                        "start_at": "2026-04-24T15:00:00",
                        "end_at": "2026-04-24T15:10:00",
                        "character_info": {
                            "character_id": 5,
                            "personality_id": 3,
                            "hidden_prompt": None
                        },
                        "messages": [
                            {"chat_message_id": 13, "sender_type": "USER", "content": "오늘은 태호도 같이 놀았어!"},
                            {"chat_message_id": 14, "sender_type": "SYSTEM", "content": "정말? 셋이서 어떻게 놀았어?"},
                            {"chat_message_id": 15, "sender_type": "USER", "content": "우리 같이 블록으로 성 만들었어. 내가 제일 높이 쌓았어!"},
                            {"chat_message_id": 16, "sender_type": "SYSTEM", "content": "셋이서 협동해서 만들었구나! 그 기분이 어땠어?"},
                            {"chat_message_id": 17, "sender_type": "USER", "content": "되게 좋았어. 친구랑 같이 하면 더 멋진 거 만들 수 있어."}
                        ]
                    }
                ]
            }
        },

        # 케이스 4: 지아 4세 lv4 — 숫자/색깔 놀이 (EDUCATION 인지 발달 검증)
        {
            "request": {
                "profile_id": 4,
                "name": "지아",
                "birth_date": "2021-10-24",
                "gender": "FEMALE",
                "development_level": 4,
                "chat_history": [
                    {
                        "chat_session_id": 4001,
                        "start_at": "2026-04-21T10:30:00",
                        "end_at": "2026-04-21T10:40:00",
                        "character_info": {
                            "character_id": 7,
                            "personality_id": 3,
                            "hidden_prompt": "스티커를 벽에 붙이지 말고 종이에만 붙이도록 알려줘."
                        },
                        "messages": [
                            {"chat_message_id": 1, "sender_type": "USER", "content": "일, 이, 삼, 사, 오!"},
                            {"chat_message_id": 2, "sender_type": "SYSTEM", "content": "우와, 다섯까지 셌어! 이번엔 더 높이까지 세볼까?"},
                            {"chat_message_id": 3, "sender_type": "USER", "content": "육, 칠, 팔, 구... 십?"},
                            {"chat_message_id": 4, "sender_type": "SYSTEM", "content": "맞아, 십! 지아 잘하는데? 숫자 세는 거 좋아해?"},
                            {"chat_message_id": 5, "sender_type": "USER", "content": "응! 계단 올라갈 때 항상 세."}
                        ]
                    },
                    {
                        "chat_session_id": 4002,
                        "start_at": "2026-04-23T11:00:00",
                        "end_at": "2026-04-23T11:09:00",
                        "character_info": {
                            "character_id": 7,
                            "personality_id": 3,
                            "hidden_prompt": None
                        },
                        "messages": [
                            {"chat_message_id": 6, "sender_type": "USER", "content": "빨강이 제일 예뻐!"},
                            {"chat_message_id": 7, "sender_type": "SYSTEM", "content": "빨강! 지아가 좋아하는 것 중에 빨간 게 뭐 있어?"},
                            {"chat_message_id": 8, "sender_type": "USER", "content": "딸기! 토마토! 장미꽃!"},
                            {"chat_message_id": 9, "sender_type": "SYSTEM", "content": "정말 많이 알고 있네. 파란색은?"},
                            {"chat_message_id": 10, "sender_type": "USER", "content": "하늘이랑 바다! 파랑도 예뻐."}
                        ]
                    },
                    {
                        "chat_session_id": 4003,
                        "start_at": "2026-04-25T14:00:00",
                        "end_at": "2026-04-25T14:10:00",
                        "character_info": {
                            "character_id": 7,
                            "personality_id": 3,
                            "hidden_prompt": None
                        },
                        "messages": [
                            {"chat_message_id": 11, "sender_type": "USER", "content": "사과 두 개랑 귤 세 개면 몇 개야?"},
                            {"chat_message_id": 12, "sender_type": "SYSTEM", "content": "같이 세볼까? 하나, 둘... 셋, 넷, 다섯! 다섯 개야."},
                            {"chat_message_id": 13, "sender_type": "USER", "content": "다섯 개! 내가 먹을 수 있어?"},
                            {"chat_message_id": 14, "sender_type": "SYSTEM", "content": "그건 엄마한테 물어봐야지. 지아가 나눠 먹고 싶은 사람 있어?"},
                            {"chat_message_id": 15, "sender_type": "USER", "content": "동생이랑 반씩 나눠 먹을래!"}
                        ]
                    }
                ]
            }
        },

        # 케이스 5: 유찬 5세 lv4 — 부모/가족 이야기 (COMMUNICATION 애착 검증)
        {
            "request": {
                "profile_id": 5,
                "name": "유찬",
                "birth_date": "2020-06-24",
                "gender": "MALE",
                "development_level": 4,
                "chat_history": [
                    {
                        "chat_session_id": 5001,
                        "start_at": "2026-04-22T19:00:00",
                        "end_at": "2026-04-22T19:10:00",
                        "character_info": {
                            "character_id": 9,
                            "personality_id": 3,
                            "hidden_prompt": None
                        },
                        "messages": [
                            {"chat_message_id": 1, "sender_type": "USER", "content": "아빠가 오늘 늦게 들어왔어."},
                            {"chat_message_id": 2, "sender_type": "SYSTEM", "content": "아빠 늦게 오면 기다리느라 힘들었겠다. 보고 싶었어?"},
                            {"chat_message_id": 3, "sender_type": "USER", "content": "응, 아빠랑 같이 놀고 싶었는데 이미 자야 했어."},
                            {"chat_message_id": 4, "sender_type": "SYSTEM", "content": "아쉬웠겠다. 내일 아침에 아빠한테 같이 놀고 싶다고 말해봐."},
                            {"chat_message_id": 5, "sender_type": "USER", "content": "아빠가 피곤하면 어떡해?"},
                            {"chat_message_id": 6, "sender_type": "SYSTEM", "content": "피곤해도 유찬이가 말해주면 아빠는 기뻐할 거야. 부모님은 유찬이 얼굴 보는 게 힘이 돼."}
                        ]
                    },
                    {
                        "chat_session_id": 5002,
                        "start_at": "2026-04-25T19:30:00",
                        "end_at": "2026-04-25T19:38:00",
                        "character_info": {
                            "character_id": 9,
                            "personality_id": 3,
                            "hidden_prompt": None
                        },
                        "messages": [
                            {"chat_message_id": 7, "sender_type": "USER", "content": "오늘 엄마랑 마트 갔어!"},
                            {"chat_message_id": 8, "sender_type": "SYSTEM", "content": "엄마랑 같이 가서 재밌었겠다! 뭐 샀어?"},
                            {"chat_message_id": 9, "sender_type": "USER", "content": "내가 좋아하는 요구르트 샀어. 내가 골랐어."},
                            {"chat_message_id": 10, "sender_type": "SYSTEM", "content": "유찬이가 직접 골랐구나, 잘했어! 엄마한테 고맙다고 했어?"},
                            {"chat_message_id": 11, "sender_type": "USER", "content": "응, 고마워요 했어."},
                            {"chat_message_id": 12, "sender_type": "SYSTEM", "content": "그렇게 말해주면 엄마가 정말 기뻤을 거야. 유찬이 다정하다!"}
                        ]
                    }
                ]
            }
        },

        # 케이스 6: 나은 2세 lv2 — 짧은 발화, 반복 단어 (키워드 빈도 및 짧은 요약 검증)
        {
            "request": {
                "profile_id": 6,
                "name": "나은",
                "birth_date": "2023-05-24",
                "gender": "FEMALE",
                "development_level": 2,
                "chat_history": [
                    {
                        "chat_session_id": 6001,
                        "start_at": "2026-04-22T10:00:00",
                        "end_at": "2026-04-22T10:06:00",
                        "character_info": {
                            "character_id": 11,
                            "personality_id": 2,
                            "hidden_prompt": "아이가 모빌을 잡아당기지 않도록 알려줘."
                        },
                        "messages": [
                            {"chat_message_id": 1, "sender_type": "USER", "content": "맘마!"},
                            {"chat_message_id": 2, "sender_type": "SYSTEM", "content": "배고프구나? 맘마 먹고 싶어?"},
                            {"chat_message_id": 3, "sender_type": "USER", "content": "맘마, 맘마."},
                            {"chat_message_id": 4, "sender_type": "SYSTEM", "content": "그래, 맘마 시간이야. 엄마한테 가볼까?"},
                            {"chat_message_id": 5, "sender_type": "USER", "content": "엄마!"},
                            {"chat_message_id": 6, "sender_type": "SYSTEM", "content": "엄마 부르자. 엄마~!"}
                        ]
                    },
                    {
                        "chat_session_id": 6002,
                        "start_at": "2026-04-24T09:30:00",
                        "end_at": "2026-04-24T09:36:00",
                        "character_info": {
                            "character_id": 11,
                            "personality_id": 2,
                            "hidden_prompt": None
                        },
                        "messages": [
                            {"chat_message_id": 7, "sender_type": "USER", "content": "이거!"},
                            {"chat_message_id": 8, "sender_type": "SYSTEM", "content": "이게 뭐야? 공이야?"},
                            {"chat_message_id": 9, "sender_type": "USER", "content": "공, 공!"},
                            {"chat_message_id": 10, "sender_type": "SYSTEM", "content": "맞아, 동그란 공이야! 나은이 공 좋아해?"},
                            {"chat_message_id": 11, "sender_type": "USER", "content": "응!"},
                            {"chat_message_id": 12, "sender_type": "SYSTEM", "content": "그럼 같이 굴려볼까? 공 굴려~!"}
                        ]
                    }
                ]
            }
        }
    ]

    with OUTPUT_PATH.open("w", encoding="utf-8") as f:
        json.dump(test_cases, f, ensure_ascii=False, indent=2)

    print(f"Saved {len(test_cases)} cases to: {OUTPUT_PATH}")


if __name__ == "__main__":
    generate()
