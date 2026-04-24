ALTER TABLE chat_messages ADD COLUMN is_interrupted TINYINT(1) NOT NULL DEFAULT 0;

ALTER TABLE `bbaekkom`.`chat_messages` 
CHANGE COLUMN `is_interrupted` `is_interrupted` TINYINT(1) UNSIGNED NOT NULL DEFAULT '0' AFTER `response_latency_ms`;
