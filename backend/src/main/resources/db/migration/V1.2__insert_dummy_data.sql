-- Dummy data for local development and API testing.
-- Based on V1__init.sql and V1.1__add_is_interrupted_to_chat_messages.sql.
-- Insert order follows FK dependencies:
-- personalities, users -> profiles -> characters -> faces / hidden_prompts
-- -> chat_sessions -> chat_messages -> reports -> report_keywords / report_guides

USE `bbaekkom`;

-- ---------------------------------------------------------------------------
-- Personality master data
-- 1. 까칠한 성격  2. 소심한 성격  3. 밝은 성격
-- Names are stored in English for application use.
-- ---------------------------------------------------------------------------
INSERT INTO `personalities` (`personality_id`, `personality_name`)
VALUES
  (1, 'prickly'),
  (2, 'shy'),
  (3, 'cheerful');

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------
INSERT INTO `users` (
  `user_id`, `email`, `provider`, `pin_hash`, `is_push_enabled`, `created_at`, `updated_at`
)
VALUES
  (1, 'minji.parent@example.com', 'kakao', '$2a$10$dummyhashminji000000000000000000000000000000000000', 1, NOW() - INTERVAL 40 DAY, NOW() - INTERVAL 1 DAY),
  (2, 'junho.family@example.com', 'google', '$2a$10$dummyhashjunho000000000000000000000000000000000000', 1, NOW() - INTERVAL 35 DAY, NOW() - INTERVAL 2 DAY),
  (3, 'sora.home@example.com', 'naver', NULL, 0, NOW() - INTERVAL 28 DAY, NOW() - INTERVAL 3 DAY);

-- ---------------------------------------------------------------------------
-- Child profiles: 2 profiles per user
-- ---------------------------------------------------------------------------
INSERT INTO `profiles` (
  `profile_id`, `user_id`, `name`, `birth_date`, `gender`, `development_level`,
  `last_selected_at`, `created_at`, `updated_at`
)
VALUES
  (1, 1, '하윤', CURRENT_DATE - INTERVAL 5 YEAR - INTERVAL 3 MONTH, 'FEMALE', 4, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 39 DAY, NOW() - INTERVAL 1 DAY),
  (2, 1, '도윤', CURRENT_DATE - INTERVAL 3 YEAR - INTERVAL 8 MONTH, 'MALE', 3, NOW() - INTERVAL 4 DAY, NOW() - INTERVAL 38 DAY, NOW() - INTERVAL 4 DAY),
  (3, 2, '서준', CURRENT_DATE - INTERVAL 6 YEAR - INTERVAL 1 MONTH, 'MALE', 5, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 34 DAY, NOW() - INTERVAL 2 DAY),
  (4, 2, '지아', CURRENT_DATE - INTERVAL 4 YEAR - INTERVAL 6 MONTH, 'FEMALE', 4, NOW() - INTERVAL 6 DAY, NOW() - INTERVAL 33 DAY, NOW() - INTERVAL 6 DAY),
  (5, 3, '유찬', CURRENT_DATE - INTERVAL 5 YEAR - INTERVAL 10 MONTH, 'MALE', 4, NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 27 DAY, NOW() - INTERVAL 3 DAY),
  (6, 3, '나은', CURRENT_DATE - INTERVAL 2 YEAR - INTERVAL 11 MONTH, 'FEMALE', 2, NOW() - INTERVAL 5 DAY, NOW() - INTERVAL 26 DAY, NOW() - INTERVAL 5 DAY);

-- ---------------------------------------------------------------------------
-- Characters: 2 characters per profile.
-- voice_type stores speech/tone style, not a concrete audio asset.
-- ---------------------------------------------------------------------------
INSERT INTO `characters` (
  `character_id`, `profile_id`, `personality_id`, `character_name`, `object_name`,
  `character_image_url`, `face_position`, `speaking_style`, `voice_type`,
  `last_chat_at`, `last_timer_minutes`, `created_at`, `updated_at`
)
VALUES
  (1, 1, 3, '토리', '토끼 인형', 'https://example.com/characters/tori.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 38, 'y', 42), 'rightEye', JSON_OBJECT('x', 61, 'y', 42), 'nose', JSON_OBJECT('x', 50, 'y', 54), 'mouth', JSON_OBJECT('x', 50, 'y', 66)), '다정하게 맞장구치며 짧게 말해요', 'warm_friendly_tone', NOW() - INTERVAL 1 DAY, 10, NOW() - INTERVAL 30 DAY, NOW() - INTERVAL 1 DAY),
  (2, 1, 2, '몽실', '구름 쿠션', 'https://example.com/characters/mongsil.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 35, 'y', 40), 'rightEye', JSON_OBJECT('x', 64, 'y', 40), 'nose', JSON_OBJECT('x', 50, 'y', 52), 'mouth', JSON_OBJECT('x', 50, 'y', 64)), '조심스럽게 질문하고 기다려줘요', 'soft_careful_tone', NOW() - INTERVAL 2 DAY, 15, NOW() - INTERVAL 29 DAY, NOW() - INTERVAL 2 DAY),
  (3, 2, 1, '콩콩', '공룡 피규어', 'https://example.com/characters/kongkong.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 37, 'y', 43), 'rightEye', JSON_OBJECT('x', 62, 'y', 43), 'nose', JSON_OBJECT('x', 50, 'y', 55), 'mouth', JSON_OBJECT('x', 50, 'y', 68)), '장난스럽지만 선을 지키며 말해요', 'playful_prickly_tone', NOW() - INTERVAL 3 DAY, 20, NOW() - INTERVAL 28 DAY, NOW() - INTERVAL 3 DAY),
  (4, 2, 2, '바미', '곰 담요', 'https://example.com/characters/bami.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 39, 'y', 41), 'rightEye', JSON_OBJECT('x', 60, 'y', 41), 'nose', JSON_OBJECT('x', 50, 'y', 53), 'mouth', JSON_OBJECT('x', 50, 'y', 65)), '천천히 안심시키는 말투예요', 'calm_reassuring_tone', NOW() - INTERVAL 4 DAY, 10, NOW() - INTERVAL 27 DAY, NOW() - INTERVAL 4 DAY),
  (5, 3, 3, '루루', '로봇 장난감', 'https://example.com/characters/ruru.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 36, 'y', 39), 'rightEye', JSON_OBJECT('x', 63, 'y', 39), 'nose', JSON_OBJECT('x', 50, 'y', 51), 'mouth', JSON_OBJECT('x', 50, 'y', 63)), '또렷하고 신나게 설명해요', 'clear_upbeat_tone', NOW() - INTERVAL 2 DAY, 15, NOW() - INTERVAL 26 DAY, NOW() - INTERVAL 2 DAY),
  (6, 3, 2, '모모', '고래 베개', 'https://example.com/characters/momo.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 38, 'y', 42), 'rightEye', JSON_OBJECT('x', 61, 'y', 42), 'nose', JSON_OBJECT('x', 50, 'y', 54), 'mouth', JSON_OBJECT('x', 50, 'y', 66)), '낮고 부드럽게 마음을 물어봐요', 'gentle_sleepy_tone', NOW() - INTERVAL 5 DAY, 10, NOW() - INTERVAL 25 DAY, NOW() - INTERVAL 5 DAY),
  (7, 4, 3, '피코', '별 스티커', 'https://example.com/characters/pico.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 35, 'y', 42), 'rightEye', JSON_OBJECT('x', 64, 'y', 42), 'nose', JSON_OBJECT('x', 50, 'y', 55), 'mouth', JSON_OBJECT('x', 50, 'y', 67)), '밝게 칭찬하고 리듬감 있게 말해요', 'bright_rhythmic_tone', NOW() - INTERVAL 1 DAY, 20, NOW() - INTERVAL 24 DAY, NOW() - INTERVAL 1 DAY),
  (8, 4, 1, '나무', '작은 화분', 'https://example.com/characters/namu.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 40, 'y', 43), 'rightEye', JSON_OBJECT('x', 59, 'y', 43), 'nose', JSON_OBJECT('x', 50, 'y', 56), 'mouth', JSON_OBJECT('x', 50, 'y', 67)), '툭툭 말하지만 필요한 설명은 해줘요', 'dry_practical_tone', NOW() - INTERVAL 6 DAY, 10, NOW() - INTERVAL 23 DAY, NOW() - INTERVAL 6 DAY),
  (9, 5, 3, '보리', '강아지 인형', 'https://example.com/characters/bori.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 37, 'y', 41), 'rightEye', JSON_OBJECT('x', 62, 'y', 41), 'nose', JSON_OBJECT('x', 50, 'y', 53), 'mouth', JSON_OBJECT('x', 50, 'y', 65)), '친구처럼 활기차게 반응해요', 'friendly_energetic_tone', NOW() - INTERVAL 3 DAY, 15, NOW() - INTERVAL 22 DAY, NOW() - INTERVAL 3 DAY),
  (10, 5, 1, '반짝', '자동차 장난감', 'https://example.com/characters/banjjak.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 36, 'y', 40), 'rightEye', JSON_OBJECT('x', 63, 'y', 40), 'nose', JSON_OBJECT('x', 50, 'y', 52), 'mouth', JSON_OBJECT('x', 50, 'y', 64)), '시원시원하고 약간 까칠하게 말해요', 'confident_blunt_tone', NOW() - INTERVAL 4 DAY, 20, NOW() - INTERVAL 21 DAY, NOW() - INTERVAL 4 DAY),
  (11, 6, 2, '라라', '달 모빌', 'https://example.com/characters/rara.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 39, 'y', 42), 'rightEye', JSON_OBJECT('x', 60, 'y', 42), 'nose', JSON_OBJECT('x', 50, 'y', 54), 'mouth', JSON_OBJECT('x', 50, 'y', 66)), '작고 포근한 목소리처럼 말해요', 'quiet_cozy_tone', NOW() - INTERVAL 5 DAY, 10, NOW() - INTERVAL 20 DAY, NOW() - INTERVAL 5 DAY),
  (12, 6, 3, '쭈쭈', '오리 목욕 장난감', 'https://example.com/characters/jjuzzu.png', JSON_OBJECT('leftEye', JSON_OBJECT('x', 38, 'y', 43), 'rightEye', JSON_OBJECT('x', 61, 'y', 43), 'nose', JSON_OBJECT('x', 50, 'y', 55), 'mouth', JSON_OBJECT('x', 50, 'y', 68)), '의성어를 섞어 즐겁게 말해요', 'bouncy_soundplay_tone', NOW() - INTERVAL 2 DAY, 10, NOW() - INTERVAL 19 DAY, NOW() - INTERVAL 2 DAY);

-- ---------------------------------------------------------------------------
-- Face parts by personality and emotion
-- ---------------------------------------------------------------------------
INSERT INTO `faces` (`face_id`, `personality_id`, `emotion`, `left_eye_url`, `right_eye_url`, `nose_url`, `mouth_url`)
VALUES
  (1, 1, 'HAPPY', 'https://example.com/faces/prickly/happy-left-eye.png', 'https://example.com/faces/prickly/happy-right-eye.png', 'https://example.com/faces/prickly/nose.png', 'https://example.com/faces/prickly/happy-mouth.png'),
  (2, 1, 'ANGRY', 'https://example.com/faces/prickly/angry-left-eye.png', 'https://example.com/faces/prickly/angry-right-eye.png', 'https://example.com/faces/prickly/nose.png', 'https://example.com/faces/prickly/angry-mouth.png'),
  (3, 1, 'BORING', 'https://example.com/faces/prickly/boring-left-eye.png', 'https://example.com/faces/prickly/boring-right-eye.png', 'https://example.com/faces/prickly/nose.png', 'https://example.com/faces/prickly/boring-mouth.png'),
  (4, 2, 'HAPPY', 'https://example.com/faces/shy/happy-left-eye.png', 'https://example.com/faces/shy/happy-right-eye.png', 'https://example.com/faces/shy/nose.png', 'https://example.com/faces/shy/happy-mouth.png'),
  (5, 2, 'CRY', 'https://example.com/faces/shy/cry-left-eye.png', 'https://example.com/faces/shy/cry-right-eye.png', 'https://example.com/faces/shy/nose.png', 'https://example.com/faces/shy/cry-mouth.png'),
  (6, 2, 'BORING', 'https://example.com/faces/shy/boring-left-eye.png', 'https://example.com/faces/shy/boring-right-eye.png', 'https://example.com/faces/shy/nose.png', 'https://example.com/faces/shy/boring-mouth.png'),
  (7, 3, 'HAPPY', 'https://example.com/faces/cheerful/happy-left-eye.png', 'https://example.com/faces/cheerful/happy-right-eye.png', 'https://example.com/faces/cheerful/nose.png', 'https://example.com/faces/cheerful/happy-mouth.png'),
  (8, 3, 'LAUGHING', 'https://example.com/faces/cheerful/laugh-left-eye.png', 'https://example.com/faces/cheerful/laugh-right-eye.png', 'https://example.com/faces/cheerful/nose.png', 'https://example.com/faces/cheerful/laugh-mouth.png'),
  (9, 3, 'CRY', 'https://example.com/faces/cheerful/cry-left-eye.png', 'https://example.com/faces/cheerful/cry-right-eye.png', 'https://example.com/faces/cheerful/nose.png', 'https://example.com/faces/cheerful/cry-mouth.png');

-- ---------------------------------------------------------------------------
-- Hidden prompts: parent-like guidance tailored to each object.
-- Each character has 2 prompts: one safety rule and one care/usage habit.
-- ---------------------------------------------------------------------------
INSERT INTO `hidden_prompts` (`hidden_prompt_id`, `character_id`, `prompt`, `created_at`, `updated_at`)
VALUES
  (1, 1, '토끼 인형은 던지거나 밟지 말고, 안거나 옆에 눕혀서 소중히 다루도록 알려준다.', NOW() - INTERVAL 20 DAY, NOW() - INTERVAL 1 DAY),
  (2, 1, '토끼 인형이 더러워졌을 때는 혼자 물에 담그지 말고 보호자에게 닦아 달라고 말하도록 알려준다.', NOW() - INTERVAL 20 DAY, NOW() - INTERVAL 1 DAY),
  (3, 2, '쿠션은 얼굴을 세게 누르거나 친구에게 던지지 않고, 쉬고 싶을 때 기대는 물건이라고 알려준다.', NOW() - INTERVAL 20 DAY, NOW() - INTERVAL 2 DAY),
  (4, 2, '쿠션 위에서 뛰면 넘어질 수 있으니 바닥에 앉아 기대거나 안고 쉬도록 알려준다.', NOW() - INTERVAL 20 DAY, NOW() - INTERVAL 2 DAY),
  (5, 3, '공룡 피규어는 입에 넣거나 친구를 찌르지 말고, 바닥에서 안전하게 놀이하도록 알려준다.', NOW() - INTERVAL 19 DAY, NOW() - INTERVAL 3 DAY),
  (6, 3, '공룡 놀이가 끝나면 작은 부품이 없어지지 않게 상자에 넣어 정리하도록 알려준다.', NOW() - INTERVAL 19 DAY, NOW() - INTERVAL 3 DAY),
  (7, 4, '담요는 목에 감고 뛰면 위험하니, 잘 때 덮거나 앉아서 포근하게 쓰도록 알려준다.', NOW() - INTERVAL 18 DAY, NOW() - INTERVAL 4 DAY),
  (8, 4, '담요를 바닥에 오래 끌고 다니면 더러워질 수 있으니 침대나 소파 위에 정리하도록 알려준다.', NOW() - INTERVAL 18 DAY, NOW() - INTERVAL 4 DAY),
  (9, 5, '로봇 장난감은 물에 넣지 말고, 작은 부품을 억지로 잡아당기지 않도록 알려준다.', NOW() - INTERVAL 17 DAY, NOW() - INTERVAL 2 DAY),
  (10, 5, '로봇이 움직이지 않을 때는 세게 두드리지 말고 전원과 건전지를 보호자와 함께 확인하도록 알려준다.', NOW() - INTERVAL 17 DAY, NOW() - INTERVAL 2 DAY),
  (11, 6, '베개는 친구를 때리는 데 쓰지 않고, 쉬거나 잠잘 때 머리를 편하게 받치는 물건이라고 알려준다.', NOW() - INTERVAL 16 DAY, NOW() - INTERVAL 5 DAY),
  (12, 6, '베개를 바닥에 던져두지 말고 잠자리 위에 놓아 깨끗하게 쓰도록 알려준다.', NOW() - INTERVAL 16 DAY, NOW() - INTERVAL 5 DAY),
  (13, 7, '스티커는 벽이나 가구가 아니라 종이와 정해진 판에 붙이도록 알려준다.', NOW() - INTERVAL 15 DAY, NOW() - INTERVAL 1 DAY),
  (14, 7, '스티커를 친구 몸이나 머리카락에 붙이지 않고, 붙이고 싶은 곳을 먼저 물어보도록 알려준다.', NOW() - INTERVAL 15 DAY, NOW() - INTERVAL 1 DAY),
  (15, 8, '화분은 잡아당기거나 흙을 흩뿌리지 말고, 조금씩 물을 주며 관찰하도록 알려준다.', NOW() - INTERVAL 14 DAY, NOW() - INTERVAL 6 DAY),
  (16, 8, '화분 받침 밖으로 물이 넘치지 않게 컵 한 번만 주고, 잎은 부드럽게 만지도록 알려준다.', NOW() - INTERVAL 14 DAY, NOW() - INTERVAL 6 DAY),
  (17, 9, '강아지 인형은 목줄처럼 잡아끌지 말고, 안아주거나 역할놀이 친구로 대하도록 알려준다.', NOW() - INTERVAL 13 DAY, NOW() - INTERVAL 3 DAY),
  (18, 9, '인형에게 밥을 주는 놀이 뒤에는 작은 그릇과 장난감을 함께 정리하도록 알려준다.', NOW() - INTERVAL 13 DAY, NOW() - INTERVAL 3 DAY),
  (19, 10, '자동차 장난감은 사람 발이나 벽에 세게 밀지 말고, 바닥 길 위에서 굴리도록 알려준다.', NOW() - INTERVAL 12 DAY, NOW() - INTERVAL 4 DAY),
  (20, 10, '자동차가 소파 밑에 들어가면 손을 깊이 넣지 말고 보호자에게 도와 달라고 말하도록 알려준다.', NOW() - INTERVAL 12 DAY, NOW() - INTERVAL 4 DAY),
  (21, 11, '달 모빌은 잡아당기면 떨어질 수 있으니 눈으로 보고 손은 조심히 흔들도록 알려준다.', NOW() - INTERVAL 11 DAY, NOW() - INTERVAL 5 DAY),
  (22, 11, '잠들기 전 모빌을 볼 때는 일어나서 잡으려 하지 말고 누워서 조용히 바라보도록 알려준다.', NOW() - INTERVAL 11 DAY, NOW() - INTERVAL 5 DAY),
  (23, 12, '목욕 오리는 물 밖에 오래 두면 미끄러울 수 있으니, 놀고 나면 제자리에 말리도록 알려준다.', NOW() - INTERVAL 10 DAY, NOW() - INTERVAL 2 DAY),
  (24, 12, '목욕 오리를 입에 물지 않고 손으로 눌러 소리를 내며 놀도록 알려준다.', NOW() - INTERVAL 10 DAY, NOW() - INTERVAL 2 DAY);

-- ---------------------------------------------------------------------------
-- Chat sessions: 2 sessions per character
-- ---------------------------------------------------------------------------
INSERT INTO `chat_sessions` (
  `chat_session_id`, `character_id`, `is_active`, `requested_timer_minutes`,
  `actual_duration_seconds`, `started_at`, `ended_at`, `conversation_summary`
)
VALUES
  (1, 1, 0, 10, 540, NOW() - INTERVAL 8 DAY, NOW() - INTERVAL 8 DAY + INTERVAL 9 MINUTE, '하윤이 토끼 인형을 친구와 번갈아 쓰는 상황을 이야기하고 감정 표현을 연습했다.'),
  (2, 1, 0, 10, 480, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY + INTERVAL 8 MINUTE, '토끼 인형을 던지지 않고 안아주는 방법을 이야기하며 물건을 소중히 다루는 규칙을 확인했다.'),
  (3, 2, 0, 15, 780, NOW() - INTERVAL 7 DAY, NOW() - INTERVAL 7 DAY + INTERVAL 13 MINUTE, '구름이 만들어지는 과정을 상상하며 물방울과 바람에 대해 이야기했다.'),
  (4, 2, 0, 15, 720, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY + INTERVAL 12 MINUTE, '쿠션을 던지지 않고 쉬는 물건으로 사용하는 약속을 대화 속에서 반복했다.'),
  (5, 3, 0, 20, 960, NOW() - INTERVAL 6 DAY, NOW() - INTERVAL 6 DAY + INTERVAL 16 MINUTE, '공룡 경주 놀이를 하며 빠르다, 느리다, 멈추다 표현을 사용했다.'),
  (6, 3, 0, 20, 900, NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 3 DAY + INTERVAL 15 MINUTE, '공룡 피규어를 입에 넣지 않고 바닥에서 안전하게 노는 규칙을 익혔다.'),
  (7, 4, 0, 10, 420, NOW() - INTERVAL 5 DAY, NOW() - INTERVAL 5 DAY + INTERVAL 7 MINUTE, '잠들기 전 무서운 마음을 말하고 담요를 덮으며 안정감을 찾았다.'),
  (8, 4, 0, 10, 510, NOW() - INTERVAL 4 DAY, NOW() - INTERVAL 4 DAY + INTERVAL 8 MINUTE, '담요를 목에 감고 뛰면 위험하다는 점을 차분히 확인했다.'),
  (9, 5, 0, 15, 850, NOW() - INTERVAL 8 DAY, NOW() - INTERVAL 8 DAY + INTERVAL 14 MINUTE, '로봇이 우주에서 발견한 물건을 설명하며 원인과 결과를 연결했다.'),
  (10, 5, 0, 15, 780, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY + INTERVAL 13 MINUTE, '로봇 장난감을 물에 넣지 않고 조심히 조작하는 방법을 말했다.'),
  (11, 6, 0, 10, 510, NOW() - INTERVAL 7 DAY, NOW() - INTERVAL 7 DAY + INTERVAL 8 MINUTE, '고래 베개와 쉬는 시간을 이야기하며 오늘의 뿌듯한 일을 떠올렸다.'),
  (12, 6, 0, 10, 450, NOW() - INTERVAL 5 DAY, NOW() - INTERVAL 5 DAY + INTERVAL 7 MINUTE, '베개로 친구를 때리지 않고 잠잘 때 사용하는 물건이라는 규칙을 배웠다.'),
  (13, 7, 0, 20, 1020, NOW() - INTERVAL 4 DAY, NOW() - INTERVAL 4 DAY + INTERVAL 17 MINUTE, '별 스티커를 모으는 놀이를 하며 숫자 세기와 순서를 연습했다.'),
  (14, 7, 0, 20, 840, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY + INTERVAL 14 MINUTE, '스티커를 벽이 아닌 종이에 붙이는 약속을 확인했다.'),
  (15, 8, 0, 10, 480, NOW() - INTERVAL 6 DAY, NOW() - INTERVAL 6 DAY + INTERVAL 8 MINUTE, '화분에 물을 주는 방법을 설명하고 식물이 자라는 조건을 이야기했다.'),
  (16, 8, 0, 10, 540, NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 3 DAY + INTERVAL 9 MINUTE, '흙을 흩뿌리지 않고 화분을 관찰하는 태도를 연습했다.'),
  (17, 9, 0, 15, 690, NOW() - INTERVAL 5 DAY, NOW() - INTERVAL 5 DAY + INTERVAL 11 MINUTE, '강아지 인형에게 미안하다고 말하는 역할놀이로 감정 표현을 연습했다.'),
  (18, 9, 0, 15, 750, NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 3 DAY + INTERVAL 12 MINUTE, '인형을 끌지 않고 안아주는 방법을 말하며 돌봄 표현을 사용했다.'),
  (19, 10, 0, 20, 1080, NOW() - INTERVAL 4 DAY, NOW() - INTERVAL 4 DAY + INTERVAL 18 MINUTE, '자동차 정비소 놀이를 하며 역할을 정하고 문제 해결 순서를 말했다.'),
  (20, 10, 0, 20, 960, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY + INTERVAL 16 MINUTE, '자동차를 사람이나 벽에 세게 밀지 않는 안전 규칙을 익혔다.'),
  (21, 11, 0, 10, 360, NOW() - INTERVAL 6 DAY, NOW() - INTERVAL 6 DAY + INTERVAL 6 MINUTE, '달 모빌을 보며 잘 자 인사를 반복하고 오늘 좋았던 일을 말했다.'),
  (22, 11, 0, 10, 420, NOW() - INTERVAL 5 DAY, NOW() - INTERVAL 5 DAY + INTERVAL 7 MINUTE, '모빌을 잡아당기지 않고 눈으로 보는 약속을 했다.'),
  (23, 12, 0, 10, 390, NOW() - INTERVAL 4 DAY, NOW() - INTERVAL 4 DAY + INTERVAL 6 MINUTE, '목욕 놀이 상황에서 물소리 의성어를 따라 하고 차례를 기다렸다.'),
  (24, 12, 0, 10, 450, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY + INTERVAL 7 MINUTE, '목욕 오리를 놀고 난 뒤 제자리에 말리는 습관을 이야기했다.');

-- ---------------------------------------------------------------------------
-- Chat messages: 3 messages per session, using child-like but natural wording.
-- ---------------------------------------------------------------------------
INSERT INTO `chat_messages` (
  `chat_message_id`, `chat_session_id`, `sender_type`, `content`,
  `response_latency_ms`, `is_interrupted`, `created_at`
)
VALUES
  (1, 1, 'USER', '친구가 토끼 먼저 가져가서 속상했어.', NULL, 0, NOW() - INTERVAL 8 DAY),
  (2, 1, 'SYSTEM', '속상했구나. "나도 하고 싶어"라고 말하면 토리가 같이 기다려줄게.', 820, 0, NOW() - INTERVAL 8 DAY + INTERVAL 1 MINUTE),
  (3, 1, 'USER', '응, 번갈아 할래.', NULL, 0, NOW() - INTERVAL 8 DAY + INTERVAL 2 MINUTE),
  (4, 2, 'USER', '토리 날아가라 하고 던지고 싶어.', NULL, 0, NOW() - INTERVAL 1 DAY),
  (5, 2, 'SYSTEM', '토끼 인형은 아야 할 수 있어. 던지는 대신 꼭 안아주자.', 760, 0, NOW() - INTERVAL 1 DAY + INTERVAL 1 MINUTE),
  (6, 2, 'USER', '꼭 안아줄게.', NULL, 0, NOW() - INTERVAL 1 DAY + INTERVAL 2 MINUTE),
  (7, 3, 'USER', '구름은 누가 만든 거야?', NULL, 0, NOW() - INTERVAL 7 DAY),
  (8, 3, 'SYSTEM', '작은 물방울이 모이면 구름처럼 보여. 바람이 살살 데려가기도 해.', 760, 0, NOW() - INTERVAL 7 DAY + INTERVAL 1 MINUTE),
  (9, 3, 'USER', '구름 여행 가네.', NULL, 0, NOW() - INTERVAL 7 DAY + INTERVAL 2 MINUTE),
  (10, 4, 'USER', '쿠션 던지면 퐁 하고 재밌어.', NULL, 0, NOW() - INTERVAL 2 DAY),
  (11, 4, 'SYSTEM', '퐁 소리는 재미있지만 사람한테 맞으면 아파. 쿠션은 기대서 쉬는 데 쓰자.', 870, 0, NOW() - INTERVAL 2 DAY + INTERVAL 1 MINUTE),
  (12, 4, 'USER', '그럼 베개처럼 쉴래.', NULL, 0, NOW() - INTERVAL 2 DAY + INTERVAL 2 MINUTE),
  (13, 5, 'USER', '내 공룡이 제일 빨라.', NULL, 0, NOW() - INTERVAL 6 DAY),
  (14, 5, 'SYSTEM', '흥, 진짜 빠르네. 이번에는 느린 공룡도 보여줘.', 640, 0, NOW() - INTERVAL 6 DAY + INTERVAL 1 MINUTE),
  (15, 5, 'USER', '느린 공룡은 천천히 걸어.', NULL, 0, NOW() - INTERVAL 6 DAY + INTERVAL 2 MINUTE),
  (16, 6, 'USER', '공룡 입에 넣어도 돼?', NULL, 0, NOW() - INTERVAL 3 DAY),
  (17, 6, 'SYSTEM', '안 돼. 공룡은 입 말고 바닥에서 쿵쿵 놀아야 안전해.', 790, 0, NOW() - INTERVAL 3 DAY + INTERVAL 1 MINUTE),
  (18, 6, 'USER', '바닥에서 쿵쿵 할게.', NULL, 0, NOW() - INTERVAL 3 DAY + INTERVAL 2 MINUTE),
  (19, 7, 'USER', '불 끄면 무서워.', NULL, 0, NOW() - INTERVAL 5 DAY),
  (20, 7, 'SYSTEM', '무서울 수 있어. 담요 덮고 숨을 천천히 쉬어보자.', 940, 0, NOW() - INTERVAL 5 DAY + INTERVAL 1 MINUTE),
  (21, 7, 'USER', '조금 괜찮아.', NULL, 0, NOW() - INTERVAL 5 DAY + INTERVAL 2 MINUTE),
  (22, 8, 'USER', '담요 목에 감고 달릴래.', NULL, 0, NOW() - INTERVAL 4 DAY),
  (23, 8, 'SYSTEM', '그건 위험해. 담요는 목에 감지 말고 몸에 포근히 덮자.', 880, 0, NOW() - INTERVAL 4 DAY + INTERVAL 1 MINUTE),
  (24, 8, 'USER', '앉아서 덮을게.', NULL, 0, NOW() - INTERVAL 4 DAY + INTERVAL 2 MINUTE),
  (25, 9, 'USER', '로봇이 달에서 반짝 돌 찾았어.', NULL, 0, NOW() - INTERVAL 8 DAY),
  (26, 9, 'SYSTEM', '좋아! 반짝 돌은 길을 알려주는 돌일까?', 780, 0, NOW() - INTERVAL 8 DAY + INTERVAL 1 MINUTE),
  (27, 9, 'USER', '응, 집 가는 길이야.', NULL, 0, NOW() - INTERVAL 8 DAY + INTERVAL 2 MINUTE),
  (28, 10, 'USER', '로봇 목욕시킬래.', NULL, 0, NOW() - INTERVAL 2 DAY),
  (29, 10, 'SYSTEM', '로봇은 물에 들어가면 고장 날 수 있어. 마른 수건으로 닦자.', 830, 0, NOW() - INTERVAL 2 DAY + INTERVAL 1 MINUTE),
  (30, 10, 'USER', '수건으로 닦을게.', NULL, 0, NOW() - INTERVAL 2 DAY + INTERVAL 2 MINUTE),
  (31, 11, 'USER', '고래 베개랑 쉬고 싶어.', NULL, 0, NOW() - INTERVAL 7 DAY),
  (32, 11, 'SYSTEM', '좋아. 베개에 머리를 살짝 올리고 오늘 좋았던 일을 말해볼까?', 760, 0, NOW() - INTERVAL 7 DAY + INTERVAL 1 MINUTE),
  (33, 11, 'USER', '동생이 웃어서 좋았어.', NULL, 0, NOW() - INTERVAL 7 DAY + INTERVAL 2 MINUTE),
  (34, 12, 'USER', '베개로 퍽퍽 하면 재밌어.', NULL, 0, NOW() - INTERVAL 5 DAY),
  (35, 12, 'SYSTEM', '베개로 사람을 때리면 아파. 잠잘 때 머리 받치는 데 쓰자.', 810, 0, NOW() - INTERVAL 5 DAY + INTERVAL 1 MINUTE),
  (36, 12, 'USER', '머리 올릴래.', NULL, 0, NOW() - INTERVAL 5 DAY + INTERVAL 2 MINUTE),
  (37, 13, 'USER', '별 스티커 다섯 개야.', NULL, 0, NOW() - INTERVAL 4 DAY),
  (38, 13, 'SYSTEM', '하나, 둘, 셋, 넷, 다섯. 다음은 여섯이야!', 680, 0, NOW() - INTERVAL 4 DAY + INTERVAL 1 MINUTE),
  (39, 13, 'USER', '여섯 별도 붙일래.', NULL, 0, NOW() - INTERVAL 4 DAY + INTERVAL 2 MINUTE),
  (40, 14, 'USER', '스티커 벽에 붙여도 돼?', NULL, 0, NOW() - INTERVAL 1 DAY),
  (41, 14, 'SYSTEM', '벽은 안 돼. 스티커 판이나 종이에 붙이면 깔끔해.', 720, 0, NOW() - INTERVAL 1 DAY + INTERVAL 1 MINUTE),
  (42, 14, 'USER', '종이에 붙일게.', NULL, 0, NOW() - INTERVAL 1 DAY + INTERVAL 2 MINUTE),
  (43, 15, 'USER', '화분이 목말라 보여.', NULL, 0, NOW() - INTERVAL 6 DAY),
  (44, 15, 'SYSTEM', '흙이 말랐는지 살짝 보고 물을 조금 주자.', 890, 0, NOW() - INTERVAL 6 DAY + INTERVAL 1 MINUTE),
  (45, 15, 'USER', '물 조금 줄래.', NULL, 0, NOW() - INTERVAL 6 DAY + INTERVAL 2 MINUTE),
  (46, 16, 'USER', '흙 만지고 뿌릴래.', NULL, 0, NOW() - INTERVAL 3 DAY),
  (47, 16, 'SYSTEM', '흙을 뿌리면 치우기 힘들어. 손으로 살짝 만지고 다시 담아두자.', 930, 0, NOW() - INTERVAL 3 DAY + INTERVAL 1 MINUTE),
  (48, 16, 'USER', '다시 담을게.', NULL, 0, NOW() - INTERVAL 3 DAY + INTERVAL 2 MINUTE),
  (49, 17, 'USER', '강아지한테 미안해 했어.', NULL, 0, NOW() - INTERVAL 5 DAY),
  (50, 17, 'SYSTEM', '잘했어! 미안하다고 말하면 마음이 다시 가까워져.', 740, 0, NOW() - INTERVAL 5 DAY + INTERVAL 1 MINUTE),
  (51, 17, 'USER', '안아줄래.', NULL, 0, NOW() - INTERVAL 5 DAY + INTERVAL 2 MINUTE),
  (52, 18, 'USER', '강아지 끌고 갈래.', NULL, 0, NOW() - INTERVAL 3 DAY),
  (53, 18, 'SYSTEM', '끌면 인형이 아플 수 있어. 품에 안고 같이 가자.', 820, 0, NOW() - INTERVAL 3 DAY + INTERVAL 1 MINUTE),
  (54, 18, 'USER', '품에 안을게.', NULL, 0, NOW() - INTERVAL 3 DAY + INTERVAL 2 MINUTE),
  (55, 19, 'USER', '자동차 바퀴가 안 돌아가.', NULL, 0, NOW() - INTERVAL 4 DAY),
  (56, 19, 'SYSTEM', '먼저 바퀴를 보고, 다음에 나사를 확인해. 순서가 중요해.', 690, 0, NOW() - INTERVAL 4 DAY + INTERVAL 1 MINUTE),
  (57, 19, 'USER', '나사가 느슨해.', NULL, 0, NOW() - INTERVAL 4 DAY + INTERVAL 2 MINUTE),
  (58, 20, 'USER', '자동차 벽까지 쌩 밀래.', NULL, 0, NOW() - INTERVAL 2 DAY),
  (59, 20, 'SYSTEM', '벽에 세게 밀면 망가져. 바닥 길에서 천천히 굴려.', 760, 0, NOW() - INTERVAL 2 DAY + INTERVAL 1 MINUTE),
  (60, 20, 'USER', '길에서 굴릴래.', NULL, 0, NOW() - INTERVAL 2 DAY + INTERVAL 2 MINUTE),
  (61, 21, 'USER', '달아 잘 자.', NULL, 0, NOW() - INTERVAL 6 DAY),
  (62, 21, 'SYSTEM', '잘 자. 오늘 좋았던 일 하나만 작게 말해볼까?', 900, 0, NOW() - INTERVAL 6 DAY + INTERVAL 1 MINUTE),
  (63, 21, 'USER', '엄마랑 그림 그렸어.', NULL, 0, NOW() - INTERVAL 6 DAY + INTERVAL 2 MINUTE),
  (64, 22, 'USER', '모빌 잡아당기고 싶어.', NULL, 0, NOW() - INTERVAL 5 DAY),
  (65, 22, 'SYSTEM', '잡아당기면 떨어질 수 있어. 손은 아래로, 눈으로 반짝반짝 보자.', 850, 0, NOW() - INTERVAL 5 DAY + INTERVAL 1 MINUTE),
  (66, 22, 'USER', '눈으로 볼래.', NULL, 0, NOW() - INTERVAL 5 DAY + INTERVAL 2 MINUTE),
  (67, 23, 'USER', '첨벙첨벙 오리 수영해.', NULL, 0, NOW() - INTERVAL 4 DAY),
  (68, 23, 'SYSTEM', '첨벙첨벙! 이번에는 차례를 기다렸다가 출발해보자.', 710, 0, NOW() - INTERVAL 4 DAY + INTERVAL 1 MINUTE),
  (69, 23, 'USER', '기다렸다 출발!', NULL, 0, NOW() - INTERVAL 4 DAY + INTERVAL 2 MINUTE),
  (70, 24, 'USER', '오리 그냥 바닥에 둘래.', NULL, 0, NOW() - INTERVAL 2 DAY),
  (71, 24, 'SYSTEM', '목욕 오리는 놀고 나면 제자리에 세워 말리자. 그래야 깨끗해.', 730, 0, NOW() - INTERVAL 2 DAY + INTERVAL 1 MINUTE),
  (72, 24, 'USER', '제자리에 말릴게.', NULL, 0, NOW() - INTERVAL 2 DAY + INTERVAL 2 MINUTE),
  (73, 1, 'SYSTEM', '좋아. 기다릴 때는 토끼 귀를 만지면서 차례를 세어보자.', 790, 0, NOW() - INTERVAL 8 DAY + INTERVAL 3 MINUTE),
  (74, 1, 'USER', '하나 둘 하고 기다릴래.', NULL, 0, NOW() - INTERVAL 8 DAY + INTERVAL 4 MINUTE),
  (75, 2, 'SYSTEM', '토리가 기분 좋아졌대. 인형은 던지는 것보다 안아주는 게 더 좋아.', 810, 0, NOW() - INTERVAL 1 DAY + INTERVAL 3 MINUTE),
  (76, 2, 'USER', '토리랑 같이 잘래.', NULL, 0, NOW() - INTERVAL 1 DAY + INTERVAL 4 MINUTE),
  (77, 3, 'SYSTEM', '맞아. 구름이 여행하다가 비가 되어 다시 내려올 수도 있어.', 740, 0, NOW() - INTERVAL 7 DAY + INTERVAL 3 MINUTE),
  (78, 3, 'USER', '비 오면 우산 쓸래.', NULL, 0, NOW() - INTERVAL 7 DAY + INTERVAL 4 MINUTE),
  (79, 4, 'SYSTEM', '좋은 선택이야. 쉬고 싶을 때는 몽실이를 배에 올리고 숨을 천천히 쉬어보자.', 860, 0, NOW() - INTERVAL 2 DAY + INTERVAL 3 MINUTE),
  (80, 4, 'USER', '배에 올리고 쉴래.', NULL, 0, NOW() - INTERVAL 2 DAY + INTERVAL 4 MINUTE),
  (81, 5, 'SYSTEM', '흥, 이제 빠른 공룡과 느린 공룡이 서로 기다려주는 경주를 해보자.', 690, 0, NOW() - INTERVAL 6 DAY + INTERVAL 3 MINUTE),
  (82, 5, 'USER', '빠른 공룡도 기다려.', NULL, 0, NOW() - INTERVAL 6 DAY + INTERVAL 4 MINUTE),
  (83, 6, 'SYSTEM', '그래. 공룡 입은 먹는 곳이 아니고, 공룡 발은 바닥에서 걷는 곳이야.', 820, 0, NOW() - INTERVAL 3 DAY + INTERVAL 3 MINUTE),
  (84, 6, 'USER', '입에는 안 넣어.', NULL, 0, NOW() - INTERVAL 3 DAY + INTERVAL 4 MINUTE),
  (85, 7, 'SYSTEM', '잘했어. 무서운 마음이 오면 담요를 덮고 "괜찮아"라고 말해보자.', 920, 0, NOW() - INTERVAL 5 DAY + INTERVAL 3 MINUTE),
  (86, 7, 'USER', '괜찮아 하고 말할래.', NULL, 0, NOW() - INTERVAL 5 DAY + INTERVAL 4 MINUTE),
  (87, 8, 'SYSTEM', '맞아. 담요는 달리는 줄이 아니라 포근하게 쉬는 물건이야.', 870, 0, NOW() - INTERVAL 4 DAY + INTERVAL 3 MINUTE),
  (88, 8, 'USER', '포근히 덮을게.', NULL, 0, NOW() - INTERVAL 4 DAY + INTERVAL 4 MINUTE),
  (89, 9, 'SYSTEM', '그럼 로봇이 반짝 돌을 따라 천천히 집으로 돌아가 보자.', 760, 0, NOW() - INTERVAL 8 DAY + INTERVAL 3 MINUTE),
  (90, 9, 'USER', '로봇 집 찾았다.', NULL, 0, NOW() - INTERVAL 8 DAY + INTERVAL 4 MINUTE),
  (91, 10, 'SYSTEM', '수건으로 살살 닦으면 로봇이 다시 반짝일 거야.', 820, 0, NOW() - INTERVAL 2 DAY + INTERVAL 3 MINUTE),
  (92, 10, 'USER', '살살 닦을래.', NULL, 0, NOW() - INTERVAL 2 DAY + INTERVAL 4 MINUTE),
  (93, 11, 'SYSTEM', '동생이 웃어서 마음이 따뜻했구나. 그 마음을 고래가 기억해둘게.', 780, 0, NOW() - INTERVAL 7 DAY + INTERVAL 3 MINUTE),
  (94, 11, 'USER', '따뜻한 마음이야.', NULL, 0, NOW() - INTERVAL 7 DAY + INTERVAL 4 MINUTE),
  (95, 12, 'SYSTEM', '좋아. 베개는 퍽퍽 대신 토닥토닥 머리를 쉬게 해주는 친구야.', 830, 0, NOW() - INTERVAL 5 DAY + INTERVAL 3 MINUTE),
  (96, 12, 'USER', '토닥토닥 할래.', NULL, 0, NOW() - INTERVAL 5 DAY + INTERVAL 4 MINUTE),
  (97, 13, 'SYSTEM', '여섯 별을 붙이면 밤하늘이 더 반짝이겠네.', 690, 0, NOW() - INTERVAL 4 DAY + INTERVAL 3 MINUTE),
  (98, 13, 'USER', '밤하늘 반짝반짝.', NULL, 0, NOW() - INTERVAL 4 DAY + INTERVAL 4 MINUTE),
  (99, 14, 'SYSTEM', '종이에 붙이면 나중에 다시 보기도 좋아. 오늘 별 자리를 만들어볼까?', 730, 0, NOW() - INTERVAL 1 DAY + INTERVAL 3 MINUTE),
  (100, 14, 'USER', '별 자리 만들래.', NULL, 0, NOW() - INTERVAL 1 DAY + INTERVAL 4 MINUTE),
  (101, 15, 'SYSTEM', '좋아. 물을 조금 주고 잎이 반짝이는지 같이 보자.', 880, 0, NOW() - INTERVAL 6 DAY + INTERVAL 3 MINUTE),
  (102, 15, 'USER', '잎이 반짝여.', NULL, 0, NOW() - INTERVAL 6 DAY + INTERVAL 4 MINUTE),
  (103, 16, 'SYSTEM', '다시 담으면 화분이 편안해져. 손도 깨끗이 씻자.', 910, 0, NOW() - INTERVAL 3 DAY + INTERVAL 3 MINUTE),
  (104, 16, 'USER', '손 씻을래.', NULL, 0, NOW() - INTERVAL 3 DAY + INTERVAL 4 MINUTE),
  (105, 17, 'SYSTEM', '강아지가 안아줘서 고맙대. 다음에는 먼저 살살 만져보자.', 760, 0, NOW() - INTERVAL 5 DAY + INTERVAL 3 MINUTE),
  (106, 17, 'USER', '살살 만질래.', NULL, 0, NOW() - INTERVAL 5 DAY + INTERVAL 4 MINUTE),
  (107, 18, 'SYSTEM', '품에 안으면 강아지가 덜 아파. 같이 천천히 걸어가자.', 820, 0, NOW() - INTERVAL 3 DAY + INTERVAL 3 MINUTE),
  (108, 18, 'USER', '천천히 걸을래.', NULL, 0, NOW() - INTERVAL 3 DAY + INTERVAL 4 MINUTE),
  (109, 19, 'SYSTEM', '원인을 찾았네. 이제 천천히 고치고 다시 굴려보자.', 720, 0, NOW() - INTERVAL 4 DAY + INTERVAL 3 MINUTE),
  (110, 19, 'USER', '고치고 다시 출발.', NULL, 0, NOW() - INTERVAL 4 DAY + INTERVAL 4 MINUTE),
  (111, 20, 'SYSTEM', '그래. 자동차 길을 만들고 그 안에서 달리면 더 멋져.', 750, 0, NOW() - INTERVAL 2 DAY + INTERVAL 3 MINUTE),
  (112, 20, 'USER', '길 안에서 달릴래.', NULL, 0, NOW() - INTERVAL 2 DAY + INTERVAL 4 MINUTE),
  (113, 21, 'SYSTEM', '그림 그린 날이었구나. 달빛 아래서 조용히 눈을 쉬게 하자.', 890, 0, NOW() - INTERVAL 6 DAY + INTERVAL 3 MINUTE),
  (114, 21, 'USER', '눈 쉬게 할래.', NULL, 0, NOW() - INTERVAL 6 DAY + INTERVAL 4 MINUTE),
  (115, 22, 'SYSTEM', '좋아. 모빌은 손보다 눈으로 보는 장난감이야.', 840, 0, NOW() - INTERVAL 5 DAY + INTERVAL 3 MINUTE),
  (116, 22, 'USER', '손은 아래로 할래.', NULL, 0, NOW() - INTERVAL 5 DAY + INTERVAL 4 MINUTE),
  (117, 23, 'SYSTEM', '기다렸다가 출발하니까 오리가 더 안전하게 수영하네.', 720, 0, NOW() - INTERVAL 4 DAY + INTERVAL 3 MINUTE),
  (118, 23, 'USER', '안전하게 수영해.', NULL, 0, NOW() - INTERVAL 4 DAY + INTERVAL 4 MINUTE),
  (119, 24, 'SYSTEM', '잘했어. 세워서 말리면 다음 목욕 시간에도 깨끗하게 놀 수 있어.', 750, 0, NOW() - INTERVAL 2 DAY + INTERVAL 3 MINUTE),
  (120, 24, 'USER', '다음에 또 놀래.', NULL, 0, NOW() - INTERVAL 2 DAY + INTERVAL 4 MINUTE);

-- ---------------------------------------------------------------------------
-- Weekly reports: 3 reports per profile across 3 consecutive weeks.
-- The date ranges are realistic weekly windows for list/detail API testing.
-- ---------------------------------------------------------------------------
INSERT INTO `reports` (
  `report_id`, `profile_id`, `report_year`, `report_week`, `period_start_date`, `period_end_date`,
  `total_chat_sessions`, `total_chat_duration_seconds`, `days_after_birth`,
  `development_level_snapshot`, `development_summary`, `parenting_recommendation_summary`, `created_at`
)
VALUES
  (1, 1, YEAR(CURRENT_DATE - INTERVAL 20 DAY), WEEK(CURRENT_DATE - INTERVAL 20 DAY, 3), CURRENT_DATE - INTERVAL 20 DAY, CURRENT_DATE - INTERVAL 14 DAY, 2, 1260, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 1)), 4, '인형과 쿠션을 놀이 친구처럼 부르며 감정 단어를 조금씩 사용하기 시작했습니다. 아직 물건을 던지고 싶은 충동이 있어 대체 행동 안내가 필요합니다.', '물건을 던지고 싶어 할 때 바로 혼내기보다 "던지는 대신 안아주자"처럼 가능한 행동을 짧게 말해 주세요.', NOW() - INTERVAL 14 DAY),
  (2, 1, YEAR(CURRENT_DATE - INTERVAL 13 DAY), WEEK(CURRENT_DATE - INTERVAL 13 DAY, 3), CURRENT_DATE - INTERVAL 13 DAY, CURRENT_DATE - INTERVAL 7 DAY, 2, 1320, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 1)), 4, '친구, 토끼, 구름 같은 단어를 연결해 짧은 이야기를 만들었습니다. 기다리기와 번갈아 쓰기 표현도 이전보다 자연스러워졌습니다.', '차례를 기다릴 때 숫자를 세거나 인형을 안는 작은 루틴을 만들어 주세요.', NOW() - INTERVAL 7 DAY),
  (3, 1, YEAR(CURRENT_DATE - INTERVAL 6 DAY), WEEK(CURRENT_DATE - INTERVAL 6 DAY, 3), CURRENT_DATE - INTERVAL 6 DAY, CURRENT_DATE, 4, 2520, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 1)), 4, '속상함을 말로 표현하고 토끼 인형을 안아주는 대체 행동을 수용했습니다. 구름, 비, 여행처럼 상상 단어도 풍부해졌습니다.', '감정 표현 뒤에는 아이가 고를 수 있는 행동을 두 가지 정도 제시해 주세요.', NOW()),
  (4, 2, YEAR(CURRENT_DATE - INTERVAL 20 DAY), WEEK(CURRENT_DATE - INTERVAL 20 DAY, 3), CURRENT_DATE - INTERVAL 20 DAY, CURRENT_DATE - INTERVAL 14 DAY, 1, 600, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 2)), 3, '공룡 놀이에서 빠르다, 크다 같은 표현을 즐겁게 사용했습니다. 장난감 안전 규칙은 반복 안내가 필요합니다.', '놀이가 과격해질 때는 "멈춤-바닥-천천히"처럼 짧은 규칙어를 사용해 주세요.', NOW() - INTERVAL 14 DAY),
  (5, 2, YEAR(CURRENT_DATE - INTERVAL 13 DAY), WEEK(CURRENT_DATE - INTERVAL 13 DAY, 3), CURRENT_DATE - INTERVAL 13 DAY, CURRENT_DATE - INTERVAL 7 DAY, 2, 1350, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 2)), 3, '담요와 공룡을 통해 무서움과 즐거움을 번갈아 표현했습니다. 위험한 행동을 물어보고 확인하는 모습이 보였습니다.', '위험한 행동을 질문했을 때는 "물어봐서 좋아"라고 먼저 인정한 뒤 안전한 방법을 알려주세요.', NOW() - INTERVAL 7 DAY),
  (6, 2, YEAR(CURRENT_DATE - INTERVAL 6 DAY), WEEK(CURRENT_DATE - INTERVAL 6 DAY, 3), CURRENT_DATE - INTERVAL 6 DAY, CURRENT_DATE, 4, 2790, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 2)), 3, '빠른 공룡도 기다릴 수 있다고 말하며 규칙을 놀이 안에 받아들였습니다. 잠자리 불안도 담요 루틴으로 완화되었습니다.', '반대말 놀이 뒤에는 안전 규칙을 한 문장으로 정리해 주세요.', NOW()),
  (7, 3, YEAR(CURRENT_DATE - INTERVAL 20 DAY), WEEK(CURRENT_DATE - INTERVAL 20 DAY, 3), CURRENT_DATE - INTERVAL 20 DAY, CURRENT_DATE - INTERVAL 14 DAY, 2, 1200, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 3)), 5, '로봇과 우주 이야기를 통해 원인과 결과를 상상했습니다. 물건의 고장 원인을 궁금해하는 모습이 강했습니다.', '상상 이야기를 존중하되 "그래서 어떻게 됐을까?" 질문으로 사고를 확장해 주세요.', NOW() - INTERVAL 14 DAY),
  (8, 3, YEAR(CURRENT_DATE - INTERVAL 13 DAY), WEEK(CURRENT_DATE - INTERVAL 13 DAY, 3), CURRENT_DATE - INTERVAL 13 DAY, CURRENT_DATE - INTERVAL 7 DAY, 1, 650, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 3)), 5, '고래 베개와 쉬는 시간을 연결해 편안함과 따뜻함을 말했습니다. 감정 어휘가 안정적으로 사용되었습니다.', '좋았던 일을 물어보는 짧은 회고 질문을 잠자리 루틴에 넣어 주세요.', NOW() - INTERVAL 7 DAY),
  (9, 3, YEAR(CURRENT_DATE - INTERVAL 6 DAY), WEEK(CURRENT_DATE - INTERVAL 6 DAY, 3), CURRENT_DATE - INTERVAL 6 DAY, CURRENT_DATE, 4, 2590, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 3)), 5, '로봇은 물에 넣지 않는다는 규칙을 받아들이고, 베개는 쉬는 물건이라는 용도를 말로 설명했습니다.', '물건의 쓰임을 말할 때 아이가 먼저 이유를 말하도록 기다려 주세요.', NOW()),
  (10, 4, YEAR(CURRENT_DATE - INTERVAL 20 DAY), WEEK(CURRENT_DATE - INTERVAL 20 DAY, 3), CURRENT_DATE - INTERVAL 20 DAY, CURRENT_DATE - INTERVAL 14 DAY, 1, 720, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 4)), 4, '스티커와 별을 세며 숫자 순서에 관심을 보였습니다. 붙이는 장소에 대한 규칙은 아직 확인이 필요합니다.', '스티커를 시작하기 전에 붙일 종이나 판을 먼저 정해주세요.', NOW() - INTERVAL 14 DAY),
  (11, 4, YEAR(CURRENT_DATE - INTERVAL 13 DAY), WEEK(CURRENT_DATE - INTERVAL 13 DAY, 3), CURRENT_DATE - INTERVAL 13 DAY, CURRENT_DATE - INTERVAL 7 DAY, 2, 1440, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 4)), 4, '화분에 물을 주고 잎을 관찰하며 변화 단어를 사용했습니다. 돌봄 행동에 자부심을 보였습니다.', '화분 돌보기는 컵 한 번, 잎 보기, 손 씻기 순서로 반복해 주세요.', NOW() - INTERVAL 7 DAY),
  (12, 4, YEAR(CURRENT_DATE - INTERVAL 6 DAY), WEEK(CURRENT_DATE - INTERVAL 6 DAY, 3), CURRENT_DATE - INTERVAL 6 DAY, CURRENT_DATE, 4, 2880, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 4)), 4, '별 스티커를 종이에 붙이는 약속을 지켰고, 화분의 흙을 다시 담는 행동까지 이어졌습니다.', '정해진 장소에 붙이기와 정리하기를 칭찬해 주세요. 규칙을 지킨 순간을 바로 말해주는 것이 좋습니다.', NOW()),
  (13, 5, YEAR(CURRENT_DATE - INTERVAL 20 DAY), WEEK(CURRENT_DATE - INTERVAL 20 DAY, 3), CURRENT_DATE - INTERVAL 20 DAY, CURRENT_DATE - INTERVAL 14 DAY, 2, 1500, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 5)), 4, '강아지 인형을 돌보며 미안해, 안아줄래 같은 관계 표현을 사용했습니다.', '인형 돌봄 놀이를 실제 친구 관계와 연결해 "살살", "먼저 물어보기" 표현을 반복해 주세요.', NOW() - INTERVAL 14 DAY),
  (14, 5, YEAR(CURRENT_DATE - INTERVAL 13 DAY), WEEK(CURRENT_DATE - INTERVAL 13 DAY, 3), CURRENT_DATE - INTERVAL 13 DAY, CURRENT_DATE - INTERVAL 7 DAY, 1, 900, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 5)), 4, '자동차 정비 놀이에서 바퀴, 나사, 출발 같은 순서 단어를 말했습니다.', '역할놀이에서는 먼저-다음-마지막 순서 말을 넣어 아이가 과정을 설명하게 해 주세요.', NOW() - INTERVAL 7 DAY),
  (15, 5, YEAR(CURRENT_DATE - INTERVAL 6 DAY), WEEK(CURRENT_DATE - INTERVAL 6 DAY, 3), CURRENT_DATE - INTERVAL 6 DAY, CURRENT_DATE, 4, 3480, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 5)), 4, '인형을 품에 안고 자동차를 길 안에서 굴리는 등 안전한 놀이 경계를 수용했습니다.', '놀이 공간을 먼저 정하고, 그 안에서 자유롭게 놀 수 있도록 경계를 눈에 보이게 만들어 주세요.', NOW()),
  (16, 6, YEAR(CURRENT_DATE - INTERVAL 20 DAY), WEEK(CURRENT_DATE - INTERVAL 20 DAY, 3), CURRENT_DATE - INTERVAL 20 DAY, CURRENT_DATE - INTERVAL 14 DAY, 1, 360, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 6)), 2, '달, 잘 자 같은 짧은 수면 문장을 반복했습니다. 안정적인 마무리 인사가 잘 맞습니다.', '잠자리 전 같은 인사말을 반복해 예측 가능한 루틴을 만들어 주세요.', NOW() - INTERVAL 14 DAY),
  (17, 6, YEAR(CURRENT_DATE - INTERVAL 13 DAY), WEEK(CURRENT_DATE - INTERVAL 13 DAY, 3), CURRENT_DATE - INTERVAL 13 DAY, CURRENT_DATE - INTERVAL 7 DAY, 1, 390, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 6)), 2, '오리, 첨벙 같은 의성어를 따라 하며 차례 기다리기를 경험했습니다.', '의성어를 말한 뒤 기다렸다 출발하기처럼 짧은 행동 규칙을 붙여 주세요.', NOW() - INTERVAL 7 DAY),
  (18, 6, YEAR(CURRENT_DATE - INTERVAL 6 DAY), WEEK(CURRENT_DATE - INTERVAL 6 DAY, 3), CURRENT_DATE - INTERVAL 6 DAY, CURRENT_DATE, 4, 1620, DATEDIFF(CURRENT_DATE, (SELECT `birth_date` FROM `profiles` WHERE `profile_id` = 6)), 2, '모빌을 눈으로 보고 오리를 제자리에 말리는 등 짧은 규칙을 따라 했습니다.', '손은 아래로, 눈으로 보기, 제자리에 두기처럼 짧고 같은 순서의 말을 반복해 주세요.', NOW());

-- ---------------------------------------------------------------------------
-- Report keywords: words spoken by the child during object conversations.
-- frequency is the number of times the child used each word in the weekly sample.
-- ---------------------------------------------------------------------------
INSERT INTO `report_keywords` (`report_keyword_id`, `report_id`, `keyword`, `frequency`)
VALUES
  (1, 1, '토끼', 3), (2, 1, '쿠션', 2), (3, 1, '던져', 2),
  (4, 2, '친구', 4), (5, 2, '구름', 3), (6, 2, '기다려', 2),
  (7, 3, '토끼', 6), (8, 3, '구름', 5), (9, 3, '비', 3),
  (10, 4, '공룡', 4), (11, 4, '빨라', 3), (12, 4, '쿵쿵', 2),
  (13, 5, '담요', 4), (14, 5, '무서워', 2), (15, 5, '바닥', 3),
  (16, 6, '공룡', 7), (17, 6, '천천히', 4), (18, 6, '괜찮아', 3),
  (19, 7, '로봇', 5), (20, 7, '돌', 3), (21, 7, '길', 2),
  (22, 8, '고래', 3), (23, 8, '베개', 4), (24, 8, '좋았어', 2),
  (25, 9, '로봇', 6), (26, 9, '수건', 3), (27, 9, '베개', 5),
  (28, 10, '별', 4), (29, 10, '스티커', 5), (30, 10, '여섯', 2),
  (31, 11, '화분', 4), (32, 11, '물', 4), (33, 11, '잎', 2),
  (34, 12, '스티커', 7), (35, 12, '종이', 3), (36, 12, '흙', 3),
  (37, 13, '강아지', 5), (38, 13, '미안해', 3), (39, 13, '안아', 3),
  (40, 14, '자동차', 4), (41, 14, '바퀴', 3), (42, 14, '나사', 2),
  (43, 15, '강아지', 6), (44, 15, '자동차', 7), (45, 15, '길', 4),
  (46, 16, '달', 3), (47, 16, '잘자', 3), (48, 16, '그림', 2),
  (49, 17, '오리', 4), (50, 17, '첨벙', 4), (51, 17, '기다려', 2),
  (52, 18, '모빌', 3), (53, 18, '제자리', 3), (54, 18, '오리', 6);

-- ---------------------------------------------------------------------------
-- Report guides
-- ---------------------------------------------------------------------------
INSERT INTO `report_guides` (`report_guide_id`, `report_id`, `category`, `content`)
VALUES
  (1, 1, 'COMMUNICATION', '물건을 던지고 싶다는 말이 나오면 먼저 욕구를 인정하고, 안기나 내려놓기처럼 가능한 행동을 바로 제안해 주세요.'),
  (2, 1, 'EDUCATION', '부드러운 물건도 사람에게 맞으면 아플 수 있음을 짧은 상황 예시로 알려주세요.'),
  (3, 2, 'COMMUNICATION', '친구와 번갈아 쓰는 상황에서는 아이가 말할 수 있는 문장을 그대로 연습해 주세요.'),
  (4, 2, 'EDUCATION', '구름과 비처럼 일상에서 보이는 자연 현상을 상상 이야기로 이어가면 어휘 확장에 도움이 됩니다.'),
  (5, 3, 'COMMUNICATION', '감정을 말한 뒤 아이가 직접 행동을 고르게 하면 규칙 수용이 더 자연스럽습니다.'),
  (6, 3, 'EDUCATION', '던지지 않기, 안아주기, 제자리에 두기처럼 물건 사용 규칙을 세 단계로 반복해 주세요.'),
  (7, 4, 'COMMUNICATION', '놀이가 빨라질 때는 목소리를 낮추고 멈춤 신호를 먼저 맞춰 주세요.'),
  (8, 4, 'EDUCATION', '공룡 피규어처럼 단단한 장난감은 입에 넣지 않기와 친구를 찌르지 않기를 함께 알려주세요.'),
  (9, 5, 'COMMUNICATION', '무섭다는 말을 하면 이유를 캐묻기 전에 괜찮다는 말을 함께 반복해 주세요.'),
  (10, 5, 'EDUCATION', '담요는 목에 감는 물건이 아니라 덮는 물건이라는 용도 구분을 놀이 중 확인해 주세요.'),
  (11, 6, 'COMMUNICATION', '안전 규칙을 지켰을 때 "네가 바닥에서 놀기로 했구나"처럼 행동을 구체적으로 칭찬해 주세요.'),
  (12, 6, 'EDUCATION', '빠르다와 느리다 같은 반대말을 신체 움직임과 연결하면 이해가 오래갑니다.'),
  (13, 7, 'COMMUNICATION', '상상 이야기를 끊지 말고 아이가 만든 설정을 한 문장 받아준 뒤 질문을 이어가 주세요.'),
  (14, 7, 'EDUCATION', '로봇과 전자 장난감은 물에 넣지 않는다는 규칙을 실제 고장 상황과 연결해 설명해 주세요.'),
  (15, 8, 'COMMUNICATION', '좋았던 일을 묻는 질문은 짧고 반복적인 잠자리 루틴으로 사용하기 좋습니다.'),
  (16, 8, 'EDUCATION', '베개는 쉬는 물건이라는 쓰임을 몸의 감각과 연결해 알려주세요.'),
  (17, 9, 'COMMUNICATION', '아이가 이유를 말하려고 할 때 바로 정답을 주지 말고 잠깐 기다려 주세요.'),
  (18, 9, 'EDUCATION', '물 대신 수건, 세게 치기 대신 살살 닦기처럼 대체 행동을 한 쌍으로 알려주세요.'),
  (19, 10, 'COMMUNICATION', '숫자를 세는 중간에 틀려도 웃으며 처음부터 같이 세면 부담이 줄어듭니다.'),
  (20, 10, 'EDUCATION', '스티커 놀이는 시작 전에 붙일 곳을 정하는 준비 과정까지 놀이에 포함해 주세요.'),
  (21, 11, 'COMMUNICATION', '돌봄 행동을 할 때 아이가 관찰한 변화를 말로 다시 들려주세요.'),
  (22, 11, 'EDUCATION', '화분에는 물을 조금만 주고 흙과 잎을 관찰하는 순서를 반복해 주세요.'),
  (23, 12, 'COMMUNICATION', '규칙을 지킨 순간을 바로 알아차려 주면 아이가 다음에도 같은 행동을 선택하기 쉽습니다.'),
  (24, 12, 'EDUCATION', '스티커와 흙처럼 자리가 정해진 물건은 놀이 전후로 제자리를 함께 확인해 주세요.'),
  (25, 13, 'COMMUNICATION', '인형에게 사과하거나 안아주는 표현은 실제 친구에게 쓰는 말과 연결해 주세요.'),
  (26, 13, 'EDUCATION', '끌기보다 안기, 세게 잡기보다 살살 만지기처럼 돌봄 행동을 짝지어 알려주세요.'),
  (27, 14, 'COMMUNICATION', '자동차 정비 놀이에서는 아이가 발견한 원인을 먼저 말하게 해 주세요.'),
  (28, 14, 'EDUCATION', '바퀴, 나사, 출발처럼 순서가 있는 단어를 먼저-다음-마지막 구조로 정리해 주세요.'),
  (29, 15, 'COMMUNICATION', '까칠한 캐릭터가 규칙을 말해도 아이가 받아들인 행동을 부드럽게 다시 칭찬해 주세요.'),
  (30, 15, 'EDUCATION', '자동차는 사람이나 벽이 아니라 정한 길 안에서 굴린다는 공간 규칙을 세워 주세요.'),
  (31, 16, 'COMMUNICATION', '수면 대화에서는 긴 설명보다 같은 인사말을 반복하는 편이 안정감을 줍니다.'),
  (32, 16, 'EDUCATION', '모빌은 만지는 장난감이 아니라 눈으로 보는 물건이라는 차이를 알려주세요.'),
  (33, 17, 'COMMUNICATION', '의성어를 따라 한 뒤 바로 행동 규칙을 붙이면 놀이 흐름이 끊기지 않습니다.'),
  (34, 17, 'EDUCATION', '목욕 장난감도 차례를 기다리고 제자리에 두는 생활 습관과 연결해 주세요.'),
  (35, 18, 'COMMUNICATION', '짧은 대답이라도 아이가 규칙을 말로 반복하면 충분히 인정해 주세요.'),
  (36, 18, 'EDUCATION', '놀이가 끝난 뒤 말리기와 정리하기를 같은 순서로 반복하면 습관화에 도움이 됩니다.');
