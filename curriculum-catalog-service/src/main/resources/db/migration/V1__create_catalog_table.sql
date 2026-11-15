-- 1. PROGRAM, GRADE, SUBJECT, CURRICULAM_VERSION, TOPIC, SUB_TOPIC, CURRICULAM_TOPIC, CURRICULAM_SUB_TOPIC DATABASE
CREATE TABLE program (
    program_id BIGINT IDENTITY PRIMARY KEY,
    program_code VARCHAR(30) NOT NULL UNIQUE,
    program_name VARCHAR(100) NOT NULL,
    progrgam_description VARCHAR(255) NOT NULL,
    is_active boolean NOT NULL DEFAULT false
);

CREATE TABLE grade (
    grade_id BIGINT IDENTITY PRIMARY KEY,
    grade_number INT NOT NULL UNIQUE,
    grade_name VARCHAR(50) NOT NULL,
    is_active boolean NOT NULL DEFAULT false
);

CREATE TABLE subject (
    subject_id BIGINT IDENTITY PRIMARY KEY,
    subject_code VARCHAR(30) NOT NULL UNIQUE,
    subject_name VARCHAR(100) NOT NULL,
    subject_description VARCHAR(255) NOT NULL,
    is_active boolean NOT NULL DEFAULT false
);

CREATE TABLE curriculum_version (
    curriculum_version_id UUID IDENTITY PRIMARY KEY,
    program_id BIGINT NOT NULL,
    grade_id BIGINT NOT NULL,
    subject_id BIGINT NOT NULL,
    version_no INT NOT NULL,
    version_name VARCHAR(30) NOT NULL,
    effective_from DATE NOT NULL,
    effective_to DATE NOT NULL,
    status VARCHAR(30) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT fk_curriculum_program
        FOREIGN KEY (program_id) REFERENCES program(program_id),
    CONSTRAINT fk_curriculum_grade
        FOREIGN KEY (grade_id) REFERENCES grade(grade_id),
    CONSTRAINT fk_curriculum_subject
        FOREIGN KEY (subject_id) REFERENCES subject(subject_id),
    CONSTRAINT uq_curriculum_version
        UNIQUE (program_id, grade_id, subject_id, version_no)
);

CREATE TABLE topic (
    topic_id BIGINT IDENTITY PRIMARY KEY,
    subject_id BIGINT NOT NULL,
    topic_code VARCHAR(30) NOT NULL,
    topic_description VARCHAR(255) NOT NULL,
    topic_name VARCHAR(200) NOT NULL,
    is_active boolean NOT NULL DEFAULT false
    FOREIGN KEY (subject_id) REFERENCES subject(subject_id)
);

CREATE TABLE subtopic (
    subtopic_id BIGINT IDENTITY PRIMARY KEY,
    topic_id BIGINT NOT NULL,
    subtopic_code VARCHAR(30) NOT NULL,
    subtopic_name VARCHAR(200) NOT NULL,
    subtopic_description VARCHAR(255) NOT NULL,
    is_active boolean NOT NULL DEFAULT false
    FOREIGN KEY (topic_id) REFERENCES topic(topic_id)
);

CREATE TABLE curriculum_topic (
    curriculum_topic_id UUID IDENTITY PRIMARY KEY,
    curriculum_version_id UUID NOT NULL,
    topic_id BIGINT NOT NULL,
    display_order INT NOT NULL DEFAULT 1,
    FOREIGN KEY (curriculum_version_id)
        REFERENCES curriculum_version(curriculum_version_id),
    FOREIGN KEY (topic_id) REFERENCES topic(topic_id),
    UNIQUE (curriculum_version_id, topic_id)
);

CREATE TABLE curriculum_subtopic (
    curriculum_subtopic_id UUID IDENTITY PRIMARY KEY,
    curriculum_topic_id UUID NOT NULL,
    subtopic_id BIGINT NOT NULL,
    display_order INT NOT NULL DEFAULT 1,
    FOREIGN KEY (curriculum_topic_id)
        REFERENCES curriculum_topic(curriculum_topic_id),
    FOREIGN KEY (subtopic_id) REFERENCES subtopic(subtopic_id),
    UNIQUE (curriculum_topic_id, subtopic_id)
);




