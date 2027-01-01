-- 1. course, course_target, course_module, course_lesson, lesson_curriculum_subtopic, lesson_content, course_offering, class_session DATABASE

CREATE TABLE course (
	 course_id UUID PRIMARY KEY, 
	 course_code VARCHAR(50) UNIQUE,
	 course_name VARCHAR(200) NOT NULL, 
	 course_description TEXT, 
	 difficulty_level VARCHAR(30) NOT NULL,
	 course_type VARCHAR(20) NOT NULL DEFAULT 'REGULAR',
	 status VARCHAR(20) NOT NULL DEFAULT 'DRAFT', 
	 is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
	 version BIGINT NOT NULL DEFAULT 0, 
	 created_at TIMESTAMPTZ NOT NULL, 
	 updated_at TIMESTAMPTZ NOT NULL,
	 CONSTRAINT chk_course_difficulty_level CHECK(difficulty_level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
	 CONSTRAINT chk_course_course_type CHECK(course_type IN ('FOUNDATION', 'REGULAR', 'CRASHCOURSE')),
	 CONSTRAINT chk_course_status CHECK(status IN ('DRAFT','READY_FOR_REVIEW','PUBLISHED','ARCHIVED'))
);

CREATE TABLE course_target (
	 id UUID PRIMARY KEY, 
	 course_id UUID NOT NULL REFERENCES course(course_id),
	 curriculum_version_id UUID NOT NULL, 
	 CONSTRAINT uq_course_target UNIQUE(course_id,curriculum_version_id)
);

CREATE TABLE course_module (
	 module_id UUID PRIMARY KEY, 
	 course_id UUID NOT NULL REFERENCES course(course_id),
	 module_name VARCHAR(200) NOT NULL, 
	 description TEXT, 
	 display_order INT NOT NULL,
	 CONSTRAINT uq_module_order UNIQUE(course_id,display_order)
);

CREATE UNIQUE INDEX uq_module_name on course_module(course_id, LOWER(TRIM(module_name)));

CREATE TABLE course_lesson (
	 lesson_id UUID PRIMARY KEY, 
	 module_id UUID NOT NULL REFERENCES course_module(module_id),
	 lesson_name VARCHAR(200) NOT NULL, 
	 description TEXT, 
	 estimated_duration_minutes INT,
	 display_order INT NOT NULL, 
	 status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
	 CONSTRAINT uq_lesson_order UNIQUE(module_id,display_order)
);

CREATE TABLE lesson_curriculum_subtopic (
	 id UUID PRIMARY KEY, 
	 lesson_id UUID NOT NULL REFERENCES course_lesson(lesson_id) ON DELETE CASCADE,
	 curriculum_subtopic_id UUID NOT NULL, 
	 CONSTRAINT uq_lesson_subtopic UNIQUE(lesson_id,curriculum_subtopic_id)
);
CREATE TABLE lesson_content (
	 id UUID PRIMARY KEY, 
	 lesson_id UUID NOT NULL REFERENCES course_lesson(lesson_id) ON DELETE CASCADE,
	 content_id UUID NOT NULL, 
	 content_version_id UUID NOT NULL, 
	 display_order INT NOT NULL,
	 CONSTRAINT uq_lesson_content_version UNIQUE(lesson_id,content_version_id)
);
CREATE TABLE course_offering (
	 offering_id UUID PRIMARY KEY, 
	 course_id UUID NOT NULL REFERENCES course(course_id),
	 offering_code VARCHAR(50) NOT NULL UNIQUE, 
	 offering_name VARCHAR(200) NOT NULL,
	 start_date DATE NOT NULL, 
	 end_date DATE,
	 max_students INT, 
	 delivery_mode VARCHAR(20) NOT NULL DEFAULT 'ONLINE', 
	 batch_type VARCHAR(30) NOT NULL DEFAULT 'WEEKEND', 
	 status VARCHAR(20) NOT NULL DEFAULT 'DRAFT', 
	 course_revision BIGINT NOT NULL DEFAULT 1,
	 created_at TIMESTAMPTZ NOT NULL,
	 CONSTRAINT chk_offering_dates CHECK(end_date IS NULL OR end_date >= start_date)
);
CREATE TABLE class_session (
	 session_id UUID PRIMARY KEY, 
	 offering_id UUID NOT NULL REFERENCES course_offering(offering_id),
	 lesson_id UUID REFERENCES course_lesson(lesson_id), 
	 session_title VARCHAR(200) NOT NULL,
	 first_class_date DATE NOT NULL,
     last_class_date DATE NOT NULL,
     session_date DATE NOT NULL,
	 start_time TIME NOT NULL, 
	 end_time TIME NOT NULL, 
	 teacher_id UUID,
	 generation_strategy VARCHAR(30) NOT NULL,
	 session_status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
	 CONSTRAINT chk_session_time CHECK(end_time > start_time)
);

CREATE INDEX idx_course_target_version ON course_target(curriculum_version_id);
CREATE INDEX idx_module_course ON course_module(course_id);
CREATE INDEX idx_lesson_module ON course_lesson(module_id);
CREATE INDEX idx_lesson_subtopic ON lesson_curriculum_subtopic(curriculum_subtopic_id);
CREATE INDEX idx_lesson_content ON lesson_content(content_id);
CREATE INDEX idx_offering_course ON course_offering(course_id);
CREATE INDEX idx_session_offering_time ON class_session(offering_id,session_date,start_time);
