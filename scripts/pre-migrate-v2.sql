-- =============================================================================
-- Voluntheus 2.0 — Idempotent MySQL Pre-Migration Script (Hostinger Safe)
-- =============================================================================
-- Run this script ONCE against the live MySQL database BEFORE running:
--   npx prisma db push
--
-- What this script safely does (idempotent — safe to re-run):
--   1. Nullifies any legacy inline Base64 data URIs (`data:image/%`) or values
--      exceeding 512 chars in `users.avatar_url`, `teams.logo_url`, and
--      `teams.signature_url` before narrowing columns from LONGTEXT to VARCHAR(512).
--   2. Temporarily widens `tasks.status` ENUM (if needed) and maps legacy status
--      values:
--        TODO      -> OPEN
--        SUBMITTED -> IN_REVIEW
--        DISPUTED  -> IN_REVIEW
--   3. Ensures `tasks.team_id` exists and backfills it from `initiatives.team_id`
--      (with secondary fallback from `team_members` of the task creator/assignee).
--   4. Normalizes legacy string status/type values in `teams`, `team_applications`,
--      `collaborations`, and `member_proposals` prior to Prisma ENUM conversion.
-- =============================================================================

SET @prev_sql_safe_updates = @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;

-- -----------------------------------------------------------------------------
-- 1. Offload / Nullify oversized Base64 media blobs before VARCHAR(512) shrink
-- -----------------------------------------------------------------------------
UPDATE `users`
SET `avatar_url` = NULL
WHERE `avatar_url` IS NOT NULL
  AND (
    `avatar_url` LIKE 'data:image/%'
    OR `avatar_url` LIKE 'data:%'
    OR CHAR_LENGTH(`avatar_url`) > 512
  );

UPDATE `teams`
SET `logo_url` = NULL
WHERE `logo_url` IS NOT NULL
  AND (
    `logo_url` LIKE 'data:image/%'
    OR `logo_url` LIKE 'data:%'
    OR CHAR_LENGTH(`logo_url`) > 512
  );

UPDATE `teams`
SET `signature_url` = NULL
WHERE `signature_url` IS NOT NULL
  AND (
    `signature_url` LIKE 'data:image/%'
    OR `signature_url` LIKE 'data:%'
    OR CHAR_LENGTH(`signature_url`) > 512
  );

-- -----------------------------------------------------------------------------
-- 2. Map legacy Task.status values (TODO -> OPEN, SUBMITTED/DISPUTED -> IN_REVIEW)
-- -----------------------------------------------------------------------------
-- Temporarily allow both legacy and v2 enum values so UPDATE never fails in strict mode
ALTER TABLE `tasks`
  MODIFY COLUMN `status` ENUM(
    'TODO',
    'OPEN',
    'ASSIGNED',
    'IN_PROGRESS',
    'SUBMITTED',
    'IN_REVIEW',
    'DISPUTED',
    'COMPLETED',
    'REJECTED',
    'CANCELLED'
  ) NOT NULL DEFAULT 'ASSIGNED';

UPDATE `tasks`
SET `status` = 'OPEN'
WHERE `status` = 'TODO';

UPDATE `tasks`
SET `status` = 'IN_REVIEW'
WHERE `status` IN ('SUBMITTED', 'DISPUTED');

-- -----------------------------------------------------------------------------
-- 3. Ensure tasks.team_id exists and backfill from initiatives / teams
-- -----------------------------------------------------------------------------
SET @has_task_team_id = (
  SELECT COUNT(*)
  FROM `information_schema`.`COLUMNS`
  WHERE `TABLE_SCHEMA` = DATABASE()
    AND `TABLE_NAME` = 'tasks'
    AND `COLUMN_NAME` = 'team_id'
);

SET @add_task_team_id_sql = IF(
  @has_task_team_id = 0,
  'ALTER TABLE `tasks` ADD COLUMN `team_id` VARCHAR(191) NULL AFTER `id`',
  'SELECT ''tasks.team_id already exists'' AS info'
);

PREPARE stmt_add_task_team_id FROM @add_task_team_id_sql;
EXECUTE stmt_add_task_team_id;
DEALLOCATE PREPARE stmt_add_task_team_id;

-- Primary backfill: derive tasks.team_id directly from initiatives.team_id
UPDATE `tasks` t
INNER JOIN `initiatives` i ON i.`id` = t.`initiative_id`
SET t.`team_id` = i.`team_id`
WHERE t.`team_id` IS NULL
  AND i.`team_id` IS NOT NULL;

-- Secondary fallback (if any orphan tasks lack a matching initiative team):
-- derive from creator's or assignee's earliest team membership
UPDATE `tasks` t
INNER JOIN (
  SELECT `user_id`, MIN(`team_id`) AS `fallback_team_id`
  FROM `team_members`
  GROUP BY `user_id`
) tm ON tm.`user_id` = COALESCE(t.`created_by_id`, t.`assigned_to_id`)
SET t.`team_id` = tm.`fallback_team_id`
WHERE t.`team_id` IS NULL;

-- -----------------------------------------------------------------------------
-- 4. Normalize string columns that convert to Prisma ENUMs in v2
-- -----------------------------------------------------------------------------
UPDATE `teams`
SET `team_type` = 'VOLUNTEER'
WHERE `team_type` IS NULL
   OR `team_type` NOT IN ('VOLUNTEER', 'SCIENTIFIC', 'ACADEMIC', 'COMMUNITY');

UPDATE `team_applications`
SET `status` = 'APPROVED'
WHERE `status` = 'ACCEPTED';

UPDATE `team_applications`
SET `status` = 'PENDING'
WHERE `status` IS NULL
   OR `status` NOT IN ('PENDING', 'APPROVED', 'REJECTED');

UPDATE `collaborations`
SET `status` = 'PENDING'
WHERE `status` IS NULL
   OR `status` NOT IN ('PENDING', 'NEGOTIATING', 'ACTIVE', 'REJECTED', 'COMPLETED');

UPDATE `member_proposals`
SET `status` = 'PENDING'
WHERE `status` IS NULL
   OR `status` NOT IN ('PENDING', 'REVIEWED');

-- -----------------------------------------------------------------------------
-- 5. Post-check verification summary
-- -----------------------------------------------------------------------------
SELECT
  (SELECT COUNT(*) FROM `users` WHERE `avatar_url` LIKE 'data:%' OR CHAR_LENGTH(`avatar_url`) > 512) AS remaining_oversized_avatars,
  (SELECT COUNT(*) FROM `teams` WHERE `logo_url` LIKE 'data:%' OR CHAR_LENGTH(`logo_url`) > 512) AS remaining_oversized_logos,
  (SELECT COUNT(*) FROM `teams` WHERE `signature_url` LIKE 'data:%' OR CHAR_LENGTH(`signature_url`) > 512) AS remaining_oversized_signatures,
  (SELECT COUNT(*) FROM `tasks` WHERE `status` IN ('TODO', 'SUBMITTED', 'DISPUTED')) AS remaining_legacy_task_statuses,
  (SELECT COUNT(*) FROM `tasks` WHERE `team_id` IS NULL) AS remaining_tasks_without_team_id;

SET SQL_SAFE_UPDATES = @prev_sql_safe_updates;
