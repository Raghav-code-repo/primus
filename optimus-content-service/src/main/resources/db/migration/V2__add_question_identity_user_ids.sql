
-- =========================================================
-- V2: Add Identity UUID references to Question Bank
-- Preserve all existing numeric user IDs.
-- =========================================================

-- Question creator identity
ALTER TABLE question
    ADD COLUMN IF NOT EXISTS created_by_user_id VARCHAR(36);

-- New questions will use the UUID column.
-- Existing numeric IDs remain unchanged.
ALTER TABLE question
    ALTER COLUMN created_by DROP NOT NULL;

-- Reviewer identity (future assignment workflow)
ALTER TABLE question
    ADD COLUMN IF NOT EXISTS assigned_reviewer_user_id VARCHAR(36);


-- Review history identity
ALTER TABLE question_review_history
    ADD COLUMN IF NOT EXISTS performed_by_user_id VARCHAR(36);

ALTER TABLE question_review_history
    ALTER COLUMN performed_by DROP NOT NULL;

ALTER TABLE question_review_history
    ADD COLUMN IF NOT EXISTS assigned_reviewer_user_id VARCHAR(36);
