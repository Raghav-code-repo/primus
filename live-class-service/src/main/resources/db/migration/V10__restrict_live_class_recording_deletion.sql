-- Prevent accidental deletion of recording metadata when a live class is deleted.
-- Replaces the ON DELETE CASCADE foreign key from V9 with ON DELETE RESTRICT.
-- All existing recording rows, indexes, and unique constraints are preserved.
ALTER TABLE live_class_recordings
    DROP CONSTRAINT live_class_recordings_live_class_id_fkey;

ALTER TABLE live_class_recordings
    ADD CONSTRAINT live_class_recordings_live_class_id_fkey
    FOREIGN KEY (live_class_id) REFERENCES live_classes(id) ON DELETE RESTRICT;
