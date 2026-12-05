-- 1. optimus_content DATABASE - content, content_version, content_version_curriculum_subtopic, content_workflow_event, content_review_feedback 
CREATE SEQUENCE IF NOT EXISTS content_code_seq START 1 INCREMENT 1;
CREATE TABLE content (
    content_id UUID NOT NULL PRIMARY KEY,
    content_code VARCHAR(32) NOT NULL UNIQUE,
    content_title VARCHAR(100) NOT NULL,
    content_description TEXT,
    content_type VARCHAR(50) NOT NULL,
    owner_user_id VARCHAR(32) NOT NULL,
    is_active boolean NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT content_content_type_check CHECK (
        content_type IN (
            'PDF_DOCUMENT', 'VIDEO', 'NOTE', 'WORKSHEET', 
            'EXTERNAL_LINK', 'PRESENTATION', 'QUIZ', 'OTHER'
        )
    )
);

CREATE TABLE content_version (
    version_id UUID PRIMARY KEY,
    content_id UUID NOT NULL REFERENCES content(content_id),
    version_number INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    content_type VARCHAR(255) NOT NULL,
    status VARCHAR(255) NOT NULL,
    change_summary VARCHAR(255),
    external_url VARCHAR(255),
    file_size_bytes BIGINT,
    mime_type VARCHAR(255),
    original_file_name VARCHAR(255),
    page_count INTEGER,
    storage_key VARCHAR(255),
    created_by VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    submitted_at TIMESTAMP WITH TIME ZONE,
    approved_at TIMESTAMP WITH TIME ZONE,
    published_at TIMESTAMP WITH TIME ZONE,
	UNIQUE (content_id, version_number),
    CONSTRAINT content_version_content_type_check CHECK (
        content_type IN (
            'PDF_DOCUMENT', 'VIDEO', 'NOTE', 'WORKSHEET', 
            'EXTERNAL_LINK', 'PRESENTATION', 'QUIZ', 'OTHER'
        )
    ),
    CONSTRAINT content_version_status_check CHECK (
        status IN (
            'DRAFT', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 
            'REJECTED', 'PUBLISHED', 'ARCHIVED'
        )
    )
);


CREATE TABLE content_version_curriculum_subtopic (
    id UUID PRIMARY KEY,
    content_version_id UUID NOT NULL REFERENCES content_version(version_id),
    curriculum_subtopic_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE content_workflow_event (
    content_workflow_id UUID PRIMARY KEY,
    content_version_id UUID NOT NULL REFERENCES content_version(version_id),
    action VARCHAR(255) NOT NULL,
    actor_user_id VARCHAR(255) NOT NULL,
    from_status VARCHAR(255),
    to_status VARCHAR(255) NOT NULL,
    note VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT content_workflow_event_from_status_check CHECK (
        from_status IS NULL OR from_status IN (
            'DRAFT', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 
            'REJECTED', 'PUBLISHED', 'ARCHIVED'
        )
    ),
    CONSTRAINT content_workflow_event_to_status_check CHECK (
        to_status IN (
            'DRAFT', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 
            'REJECTED', 'PUBLISHED', 'ARCHIVED'
        )
    )
);

CREATE TABLE content_review_feedback (
    content_review_id UUID PRIMARY KEY,
    content_version_id UUID NOT NULL REFERENCES content_version(version_id),
    page_number INTEGER NOT NULL,
    anchor_text VARCHAR(255),
    comment TEXT NOT NULL,
    severity VARCHAR(255),
    status VARCHAR(255),
    created_by VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    resolved_by VARCHAR(255),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolution_note VARCHAR(255),

    CONSTRAINT content_review_feedback_severity_check CHECK (
        severity IN ('LOW', 'MEDIUM', 'HIGH', 'BLOCKER')
    ),
    CONSTRAINT content_review_feedback_status_check CHECK (
        status IN ('OPEN', 'RESOLVED')
    )
);
