SET SQL_SAFE_UPDATES = 0;

-- 1. 기존 데이터가 유효한 JSON이 아닐 경우 컬럼 타입 변경을 위해 빈 객체로 초기화
UPDATE report_guides SET content = '{}' WHERE JSON_VALID(content) = 0;

-- 2. 컬럼 타입을 JSON으로 변경
ALTER TABLE report_guides MODIFY content JSON NOT NULL;

-- 3. 테스트 및 프론트엔드 연동을 위해 더미 데이터 삽입
-- (1) 이미 report_guides에 데이터가 존재한다면, 새로운 더미 데이터 JSON으로 일괄 업데이트
UPDATE report_guides 
SET content = '{
  "observation": "하윤은 자연(구름)에 대한 호기심과 상상놀이(토리 날아가라, 구름 여행) 표현이 풍부하고, 감각·심신 조절 활동(쿠션에 기대기, 배에 인형 올리기)을 잘 받아들임.",
  "guides": [
    {
      "step": 1,
      "title": "미니 과학 활동",
      "timing": "10~15분",
      "description": "투명 유리병·뜨거운 물·얼음으로 ‘작은 구름 만들기’ 시연: 병 안 뜨거운 수증기에 뚜껑 위 얼음을 올려 구름이 생기는 모습을 관찰하며 ‘왜’ 질문을 던지고 간단한 설명을 제공하기."
    },
    {
      "step": 2,
      "title": "감각·호흡 놀이",
      "timing": "5분",
      "description": "토리 혹은 쿠션을 배에 올리고 숨을 깊게 3회 하기, “숨을 들이마시고 구름처럼 불어” 같은 의성어를 사용해 반복."
    },
    {
      "step": 3,
      "title": "역할놀이로 책임감·섬세함 기르기",
      "timing": "10분",
      "description": "인형 잠재우기 활동: 이불을 덮어주고, 인형 귀를 만지며 순서를 세기(1~5)로 미세운동과 규칙 이해 연습."
    },
    {
      "step": 4,
      "title": "인과·탐구 촉진 질문 습관",
      "timing": "놀이 중",
      "description": "“왜 그럴까?”, “다르게 하면 어떻게 될까?”를 한 번에 하나씩 묻고 하윤의 답을 확장해주기."
    },
    {
      "step": 5,
      "title": "수·순서 연습",
      "timing": "수시",
      "description": "기다릴 때 숫자를 세고, 번갈아 할 때 ‘먼저-다음’ 보드를 사용. 5~15분 단위로 짧게 반복하며 성공 시 즉시 칭찬으로 동기 강화."
    }
  ]
}';

-- (2) 만약 report_guides 테이블이 비어있거나 특정 report에 가이드가 없다면,
-- 존재하는 reports 데이터에 대해 하나씩 기본 더미 가이드 데이터를 삽입
INSERT INTO report_guides (report_id, category, content)
SELECT report_id, 'COMMUNICATION', '{
  "observation": "하윤은 자연(구름)에 대한 호기심과 상상놀이(토리 날아가라, 구름 여행) 표현이 풍부하고, 감각·심신 조절 활동(쿠션에 기대기, 배에 인형 올리기)을 잘 받아들임.",
  "guides": [
    {
      "step": 1,
      "title": "미니 과학 활동",
      "timing": "10~15분",
      "description": "투명 유리병·뜨거운 물·얼음으로 ‘작은 구름 만들기’ 시연: 병 안 뜨거운 수증기에 뚜껑 위 얼음을 올려 구름이 생기는 모습을 관찰하며 ‘왜’ 질문을 던지고 간단한 설명을 제공하기."
    },
    {
      "step": 2,
      "title": "감각·호흡 놀이",
      "timing": "5분",
      "description": "토리 혹은 쿠션을 배에 올리고 숨을 깊게 3회 하기, “숨을 들이마시고 구름처럼 불어” 같은 의성어를 사용해 반복."
    },
    {
      "step": 3,
      "title": "역할놀이로 책임감·섬세함 기르기",
      "timing": "10분",
      "description": "인형 잠재우기 활동: 이불을 덮어주고, 인형 귀를 만지며 순서를 세기(1~5)로 미세운동과 규칙 이해 연습."
    },
    {
      "step": 4,
      "title": "인과·탐구 촉진 질문 습관",
      "timing": "놀이 중",
      "description": "“왜 그럴까?”, “다르게 하면 어떻게 될까?”를 한 번에 하나씩 묻고 하윤의 답을 확장해주기."
    },
    {
      "step": 5,
      "title": "수·순서 연습",
      "timing": "수시",
      "description": "기다릴 때 숫자를 세고, 번갈아 할 때 ‘먼저-다음’ 보드를 사용. 5~15분 단위로 짧게 반복하며 성공 시 즉시 칭찬으로 동기 강화."
    }
  ]
}'
FROM reports r
WHERE NOT EXISTS (
    SELECT 1 FROM report_guides rg WHERE rg.report_id = r.report_id
);

-- 4. report_keywords 더미 데이터 10개씩 삽입
-- (기존 키워드를 전부 지우고 리포트 당 10개의 일관된 더미 키워드를 새로 구성)
DELETE FROM report_keywords;
ALTER TABLE report_keywords AUTO_INCREMENT = 1;

INSERT INTO report_keywords (report_id, keyword, frequency)
SELECT report_id, '구름', 15 FROM reports UNION ALL
SELECT report_id, '바다', 12 FROM reports UNION ALL
SELECT report_id, '놀이터', 10 FROM reports UNION ALL
SELECT report_id, '엄마', 9 FROM reports UNION ALL
SELECT report_id, '아빠', 8 FROM reports UNION ALL
SELECT report_id, '공룡', 7 FROM reports UNION ALL
SELECT report_id, '자동차', 6 FROM reports UNION ALL
SELECT report_id, '장난감', 5 FROM reports UNION ALL
SELECT report_id, '친구', 4 FROM reports UNION ALL
SELECT report_id, '사과', 3 FROM reports;

SET SQL_SAFE_UPDATES = 1;
