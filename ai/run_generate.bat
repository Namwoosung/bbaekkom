@echo off
cd /d %~dp0
python app\tests\llm_chat\generate_cases.py
if %errorlevel% neq 0 (
    echo [ERROR] 스크립트 실행 중 오류가 발생했습니다.
    pause
) else (
    echo [SUCCESS] test_cases.json이 성공적으로 갱신되었습니다.
)
