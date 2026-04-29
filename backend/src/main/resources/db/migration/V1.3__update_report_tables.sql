SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS report_emotions;
DROP TABLE IF EXISTS report_development_levels;
DROP TABLE IF EXISTS report_keywords;
DROP TABLE IF EXISTS report_guides;
DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS emotions;

SET FOREIGN_KEY_CHECKS = 1;

-- ===============================
-- emotions
-- ===============================
CREATE TABLE emotions (
    emotion_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    emotion_name VARCHAR(100) NOT NULL,
    UNIQUE KEY uq_emotion_name (emotion_name)
);

-- ===============================
-- reports
-- ===============================
CREATE TABLE reports (
    report_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    profile_id BIGINT UNSIGNED NOT NULL,
    period_start_date DATE NOT NULL,
    period_end_date DATE NOT NULL,
    total_chat_sessions INT UNSIGNED NOT NULL,
    total_chat_duration_seconds INT UNSIGNED NOT NULL,
    days_after_birth INT UNSIGNED NOT NULL,
    development_level_snapshot TINYINT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total_words_spoken INT UNSIGNED NOT NULL,
    parenting_recommendation_summary TEXT NOT NULL,
    emotion_summary TEXT NOT NULL,
    development_summary TEXT NOT NULL,

    INDEX idx_reports_profile (profile_id),
    INDEX idx_reports_period (period_start_date, period_end_date),

    CONSTRAINT fk_reports_profile
        FOREIGN KEY (profile_id) REFERENCES profiles(profile_id) ON DELETE CASCADE
);

-- ===============================
-- report_emotions
-- ===============================
CREATE TABLE report_emotions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    report_id BIGINT UNSIGNED NOT NULL,
    emotion_id BIGINT UNSIGNED NOT NULL,
    score DECIMAL(3,2) NOT NULL,

	CHECK (score >= 0.00 AND score <= 1.00),
    
    CONSTRAINT fk_report_emotions_report
        FOREIGN KEY (report_id) REFERENCES reports(report_id) ON DELETE CASCADE,
    CONSTRAINT fk_report_emotions_emotion
        FOREIGN KEY (emotion_id) REFERENCES emotions(emotion_id) ON DELETE CASCADE,

    CONSTRAINT uq_report_emotion UNIQUE (report_id, emotion_id),

    INDEX idx_report_emotions_report (report_id),
    INDEX idx_report_emotions_emotion (emotion_id)
);

-- ===============================
-- report_development_levels (1:1)
-- ===============================
CREATE TABLE report_development_levels (
    development_level_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    report_id BIGINT UNSIGNED NOT NULL,
    sentence_completeness_pct DECIMAL(5,2) NOT NULL,
    context_understanding_score DECIMAL(3,2) NOT NULL,
    mlu_score DECIMAL(4,2) NOT NULL,

	CHECK (sentence_completeness_pct >= 0.00 AND sentence_completeness_pct <= 100.00),
    CHECK (context_understanding_score >= 0.00 AND context_understanding_score <= 5.00),
	CHECK (mlu_score >= 0.00 AND mlu_score <= 10.00),
    
    CONSTRAINT fk_dev_level_report
        FOREIGN KEY (report_id) REFERENCES reports(report_id) ON DELETE CASCADE,

    CONSTRAINT uq_dev_level_report UNIQUE (report_id)
);

-- ===============================
-- report_keywords
-- ===============================
CREATE TABLE report_keywords (
    report_keyword_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    report_id BIGINT UNSIGNED NOT NULL,
    keyword VARCHAR(50) NOT NULL,
    frequency INT UNSIGNED NOT NULL,

    CONSTRAINT fk_report_keywords_report
        FOREIGN KEY (report_id) REFERENCES reports(report_id) ON DELETE CASCADE,

    INDEX idx_keywords_report (report_id)
);

-- ===============================
-- report_guides
-- ===============================
CREATE TABLE report_guides (
    report_guide_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    report_id BIGINT UNSIGNED NOT NULL,
    category ENUM('COMMUNICATION', 'EDUCATION') NOT NULL,
    content VARCHAR(2000) NOT NULL,

    CONSTRAINT fk_report_guides_report
        FOREIGN KEY (report_id) REFERENCES reports(report_id) ON DELETE CASCADE,

    INDEX idx_guides_report (report_id)
);