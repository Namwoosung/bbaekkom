ALTER TABLE `bbaekkom`.`profiles` 
CHANGE COLUMN `gender` `gender` ENUM('FEMALE', 'MALE') NOT NULL ,
CHANGE COLUMN `development_level` `development_level` TINYINT UNSIGNED NOT NULL ;
