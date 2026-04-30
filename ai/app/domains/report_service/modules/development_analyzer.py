"""
언어 발달 지표 분석 모듈.

현재는 형태소 단위 평균 발화 길이(MLU-m)를 계산한다.
추후 sentence_completeness_pct, context_understanding_score 등 추가 발달 지표가 이 모듈에 통합된다.
"""

from kiwipiepy import Kiwi

# Kiwi 초기화 비용(모델 로딩)은 서버 시작 시 1회만 부담
_kiwi = Kiwi()

# 유아동 임상 기준 상한선: 10.0 이상은 10.0으로 저장 (UI에서 "10.0+"로 표시)
_MLU_CAP: float = 10.0


def calculate_mlu_m(utterances: list[str]) -> float:
    """
    한국어 형태소 단위 평균 발화 길이(MLU-m)를 계산합니다.

    계산식: 총 형태소 수 / 총 유효 발화 수
    유아동 임상 기준에 따라 결과값은 _MLU_CAP(10.0) 이하로 제한됩니다.

    Args:
        utterances: 아이의 발화 텍스트 리스트.
            예: ["응!", "토리가 사과를 먹었어", "몰라"]

    Returns:
        MLU-m 값 (0.0 ~ 10.0).
        유효 발화(공백 제외 비어있지 않은 텍스트)가 없으면 0.0을 반환합니다.
        10.0 이상이면 10.0으로 저장되며, UI에서 "10.0+"로 표시됩니다.
    """
    valid_utterances = [u for u in utterances if u and u.strip()]

    if not valid_utterances:
        return 0.0

    total_morphemes = sum(
        len(_kiwi.tokenize(utterance)) for utterance in valid_utterances
    )

    return round(min(total_morphemes / len(valid_utterances), _MLU_CAP), 1)

# TODO: 문장 완성도 계산 구현
# TODO: 문맥 이해도 계산 구현
# TODO: 발달 요약 구현