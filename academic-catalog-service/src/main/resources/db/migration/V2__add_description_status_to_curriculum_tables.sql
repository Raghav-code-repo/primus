-- V2: Add description and status columns to curriculum_topic and curriculum_subtopic tables

ALTER TABLE curriculum_topic
    ADD COLUMN topic_description VARCHAR(1000),
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'DRAFT';

ALTER TABLE curriculum_subtopic
    ADD COLUMN subtopic_description VARCHAR(1000),
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'DRAFT';
