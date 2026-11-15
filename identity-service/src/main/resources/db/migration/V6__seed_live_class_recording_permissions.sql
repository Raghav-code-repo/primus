INSERT INTO permissions (id, code, description, active, created_at)
VALUES
    (gen_random_uuid(), 'LIVE_CLASS_RECORD_START', 'Start live class recording', TRUE, NOW()),
    (gen_random_uuid(), 'LIVE_CLASS_RECORD_STOP', 'Stop live class recording', TRUE, NOW()),
    (gen_random_uuid(), 'LIVE_CLASS_RECORD_READ', 'Read live class recording metadata', TRUE, NOW()),
    (gen_random_uuid(), 'LIVE_CLASS_REPLAY', 'Replay live class recording', TRUE, NOW())
ON CONFLICT (code) DO NOTHING;

-- TEACHER: record start/stop, record read, replay
INSERT INTO role_permissions (id, role_id, permission_id, assigned_at)
SELECT gen_random_uuid(), r.id, p.id, NOW()
FROM roles r, permissions p
WHERE r.name = 'TEACHER' AND p.code IN (
    'LIVE_CLASS_RECORD_START',
    'LIVE_CLASS_RECORD_STOP',
    'LIVE_CLASS_RECORD_READ',
    'LIVE_CLASS_REPLAY'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- ADMIN: record start/stop, record read, replay (also covered by V4 LIKE 'LIVE_CLASS_%')
INSERT INTO role_permissions (id, role_id, permission_id, assigned_at)
SELECT gen_random_uuid(), r.id, p.id, NOW()
FROM roles r, permissions p
WHERE r.name = 'ADMIN' AND p.code IN (
    'LIVE_CLASS_RECORD_START',
    'LIVE_CLASS_RECORD_STOP',
    'LIVE_CLASS_RECORD_READ',
    'LIVE_CLASS_REPLAY'
)
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- STUDENT: replay only (eligible students)
INSERT INTO role_permissions (id, role_id, permission_id, assigned_at)
SELECT gen_random_uuid(), r.id, p.id, NOW()
FROM roles r, permissions p
WHERE r.name = 'STUDENT' AND p.code = 'LIVE_CLASS_REPLAY'
ON CONFLICT (role_id, permission_id) DO NOTHING;