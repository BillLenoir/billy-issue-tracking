-- Backfill created_at for issues that existed before 0001 added the column with default 0.
-- They all get the migration time; ties are ordered by insertion (rowid).
UPDATE `issues` SET `created_at` = cast(unixepoch('subsec') * 1000 as integer) WHERE `created_at` = 0;
