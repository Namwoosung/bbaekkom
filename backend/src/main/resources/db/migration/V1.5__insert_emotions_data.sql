-- 기존 데이터 삭제
DELETE FROM emotions;

-- AUTO_INCREMENT 초기화 (선택)
ALTER TABLE emotions AUTO_INCREMENT = 1;

-- 새로운 감정 데이터 삽입
INSERT INTO emotions (emotion_name) VALUES
('행복함'),
('자랑스러움'),
('신남'),
('평온함'),
('만족스러움'),
('감사함'),
('화남'),
('불안함'),
('무서움'),
('슬픔'),
('피곤함'),
('실망스러움'),
('호기심'),
('당황함(어려움)'),
('지루함');
