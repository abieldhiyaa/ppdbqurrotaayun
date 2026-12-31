-- Migrasi: whatsapp_logs, landing_content_json pada ppdb_announcements, dan update kontak admin (0895401588510)
USE `ppdb_qurrota_ayun`;

CREATE TABLE IF NOT EXISTS `whatsapp_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `applicant_id` VARCHAR(30) NULL,
  `event_type` VARCHAR(50) NOT NULL,
  `target_phone` VARCHAR(30) NULL,
  `message_preview` TEXT NOT NULL,
  `delivery_status` ENUM('sent', 'failed', 'skipped') NOT NULL,
  `gateway_mode` VARCHAR(30) NULL,
  `gateway_message_id` VARCHAR(100) NULL,
  `error_reason` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_wa_logs_applicant` (`applicant_id`),
  KEY `idx_wa_logs_status` (`delivery_status`),
  KEY `idx_wa_logs_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tambahkan kolom landing_content_json pada ppdb_announcements jika belum ada
SET @col_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'ppdb_announcements'
    AND COLUMN_NAME = 'landing_content_json'
);
SET @sql := IF(
  @col_exists = 0,
  'ALTER TABLE `ppdb_announcements` ADD COLUMN `landing_content_json` LONGTEXT NULL AFTER `description_text`',
  'SELECT 1'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Perbarui kontak admin / panitia PPDB ke 0895401588510
UPDATE `school_profiles` SET `phone` = '0895401588510' WHERE `id` = 1;
UPDATE `announcement_settings` SET `contact_person` = 'Ustadzah / Panitia PPDB (0895401588510)' WHERE `id` = 1;
UPDATE `users` SET `phone` = '0895401588510' WHERE `id` = 'u-admin';
