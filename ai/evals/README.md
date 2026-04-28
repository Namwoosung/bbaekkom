# AI Evals

이 폴더는 운영 app 코드와 분리된 평가 전용 영역입니다.

## 목적

- llm_chat 응답 품질 평가
- latency/token 등 운영 지표 수집
- hidden_prompt 적용 적절성 검증
- DeepEval 기반 LLM-as-a-judge 평가
- 추후 stt/tts/vision/report_service 평가 확장

## 원칙

- app/ 폴더 아래 코드는 수정하지 않는다.
- app 코드는 evals를 import하지 않는다.
- evals는 app을 블랙박스처럼 호출한다.
- 운영 의존성과 평가 의존성은 분리한다.

## 초기 실행 목표

```bash
python -m evals.llm_chat.runner
```

실행 후 아래 파일이 생성되면 1차 성공이다.

evals/llm_chat/reports/raw_results.json
