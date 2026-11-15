CREATE TABLE live_class_recordings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    live_class_id UUID NOT NULL REFERENCES live_classes(id) ON DELETE CASCADE,
    egress_id VARCHAR(255),
    status VARCHAR(20) NOT NULL,
    file_name VARCHAR(255),
    storage_key VARCHAR(255),
    content_type VARCHAR(100),
    file_size_bytes BIGINT,
    duration_seconds INTEGER,
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    failure_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_live_class_recording_status
        CHECK (status IN (
            'STARTING',
            'ACTIVE',
            'STOPPING',
            'COMPLETED',
            'FAILED'
        )),

    CONSTRAINT chk_live_class_recording_file_size
        CHECK (file_size_bytes IS NULL OR file_size_bytes >= 0),

    CONSTRAINT chk_live_class_recording_duration
        CHECK (duration_seconds IS NULL OR duration_seconds > 0)
);

-- Egress ID is nullable: Java creates a STARTING record before Node returns it.
-- Unique only when populated; multiple NULLs are allowed.
CREATE UNIQUE INDEX uq_live_class_recordings_egress_id
    ON live_class_recordings (egress_id)
    WHERE egress_id IS NOT NULL;

CREATE INDEX idx_live_class_recordings_class
    ON live_class_recordings (live_class_id);

CREATE INDEX idx_live_class_recordings_status
    ON live_class_recordings (status);

-- At most one active recording lifecycle (STARTING, ACTIVE, STOPPING) per class.
CREATE UNIQUE INDEX idx_live_class_recordings_active_one_per_class
    ON live_class_recordings (live_class_id)
    WHERE status IN ('STARTING', 'ACTIVE', 'STOPPING');
