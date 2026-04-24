import asyncio
import json
import os
import sys
from datetime import date
from typing import List

# 프로젝트 루트를 path에 추가하여 app 모듈을 찾을 수 있게 함
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))))

from app.domains.llm_chat.service import generate_child_friendly_reply
from app.domains.llm_chat.schemas import (
    ChatRequest, ProfileInfo, CharacterInfo, SessionInfo, 
    UserInput, Gender, ChatResponse
)

async def run_automated_tests():
    # 1. 테스트 케이스 로드
    test_cases_path = "app/tests/llm_chat/test_cases.json"
    if not os.path.exists(test_cases_path):
        print(f"Error: {test_cases_path} 파일을 찾을 수 없습니다.")
        return

    with open(test_cases_path, "r", encoding="utf-8") as f:
        test_cases = json.load(f)

    # 2. 테스트 환경 설정 (고정 캐릭터)
    test_character = CharacterInfo(
        character_id=99,
        character_name="배꼼이",
        object_name="북극곰 인형",
        personality="다정하고 호기심 많음",
        speaking_style="아이처럼 순수하고 밝게",
        voice_type="BRIGHT"
    )
    
    test_session = SessionInfo(
        chat_session_id=999,
        actual_duration_seconds=120,
        requested_timer_minutes=10
    )

    results = []
    print("\n" + "="*100)
    print(f"{'연령':<4} | {'아이의 입력':<25} | {'AI의 답변 (텍스트)':<40} | {'감정/액션'}")
    print("-" * 100)

    # 3. 테스트 실행 (처음 10개만 먼저 샘플링하거나 전체 실행 가능)
    # 50개 전체를 돌리면 크레딧이 많이 소모되므로, 여기서는 루프를 돕니다.
    for case in test_cases:
        # 나이에 따른 발달 단계 매핑 (가이드라인 준수)
        birth_year = date.today().year - case["age"]
        profile = ProfileInfo(
            profile_id=1,
            name="테스트아이",
            birth_date=date(birth_year, 1, 1),
            gender=Gender.MALE,
            development_level=case["age"]
        )

        request = ChatRequest(
            session=test_session,
            profile=profile,
            character=test_character,
            hidden_prompt=[],
            user_input=UserInput(text=case["input"])
        )

        try:
            # 서비스 호출
            response: ChatResponse = await generate_child_friendly_reply(request)
            
            res_data = response.data.response
            print(f"{case['age']}세  | {case['input']:<25} | {res_data.text[:38]:<40} | {res_data.emotion}/{res_data.animation}")
            
            # 결과 저장용 데이터 구성
            results.append({
                "test_case": case,
                "ai_response": response.model_dump(),
            })
        except Exception as e:
            print(f"{case['age']}세  | {case['input']:<25} | ERROR: {str(e)}")

    # 4. 최종 결과 파일 저장
    output_path = "app/tests/llm_chat/test_results.json"
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    
    print("=" * 100)
    print(f"\n테스트 완료! 결과가 다음 경로에 저장되었습니다: {output_path}")

if __name__ == "__main__":
    # 비동기 실행
    asyncio.run(run_automated_tests())
