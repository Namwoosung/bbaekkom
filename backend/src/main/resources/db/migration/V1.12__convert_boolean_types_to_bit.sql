-- Boolean 성격의 TINYINT 컬럼들을 Hibernate 6 기본 매핑인 BIT(1)로 변경합니다.

-- 1. chat_sessions 테이블: is_active 변경
ALTER TABLE `chat_sessions` MODIFY `is_active` BIT(1) NOT NULL DEFAULT b'1';

-- 2. users 테이블: is_push_enabled 변경
ALTER TABLE `users` MODIFY `is_push_enabled` BIT(1) NOT NULL DEFAULT b'0';

-- 3. chat_messages 테이블: is_interrupted 변경
ALTER TABLE `chat_messages` MODIFY `is_interrupted` BIT(1) NOT NULL DEFAULT b'0';
