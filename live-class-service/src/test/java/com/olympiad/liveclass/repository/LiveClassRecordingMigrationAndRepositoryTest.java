package com.olympiad.liveclass.repository;

import com.olympiad.liveclass.entity.LiveClass;
import com.olympiad.liveclass.entity.LiveClassRecording;
import com.olympiad.liveclass.enums.LiveClassStatus;
import com.olympiad.liveclass.enums.RecordingStatus;
import com.olympiad.liveclass.security.LiveClassPrincipal;
import com.olympiad.liveclass.service.LiveClassRecordingService;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class LiveClassRecordingMigrationAndRepositoryTest {

    private static final UUID CLASS_A =
            UUID.fromString("aaaa0000-0000-0000-0000-000000000001");
    private static final UUID CLASS_B =
            UUID.fromString("aaaa0000-0000-0000-0000-000000000002");
    private static final UUID COURSE_A =
            UUID.fromString("aaaa0000-0000-0000-0000-000000000010");

    @Autowired
    private Flyway flyway;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private LiveClassRecordingRepository recordingRepository;

    @Autowired
    private LiveClassRepository liveClassRepository;

    @Autowired
    private LiveClassRecordingService recordingService;

    private final Set<UUID> insertedClasses = new LinkedHashSet<>();

    @BeforeAll
    static void resetAndMigrate(
            @Autowired Flyway flyway,
            @Autowired JdbcTemplate jdbcTemplate) {

        jdbcTemplate.execute("DROP SCHEMA public CASCADE");
        jdbcTemplate.execute("CREATE SCHEMA public");
        jdbcTemplate.execute("CREATE EXTENSION IF NOT EXISTS pgcrypto");
        flyway.migrate();
    }

    @AfterEach
    void cleanup() {
        jdbcTemplate.execute("DELETE FROM live_class_recordings");
        for (UUID classId : insertedClasses) {
            jdbcTemplate.execute("DELETE FROM live_classes WHERE id = '" + classId + "'");
        }
        insertedClasses.clear();
    }

    private void insertClass(UUID id, UUID teacherId) {
        jdbcTemplate.update(
                "INSERT INTO live_classes (id, course_id, teacher_id, title, description, " +
                        "scheduled_start, scheduled_end, status, room_name, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                id, COURSE_A, teacherId, "Test Class", null,
                Timestamp.from(Instant.now().plusSeconds(600)),
                Timestamp.from(Instant.now().plusSeconds(7200)),
                LiveClassStatus.SCHEDULED.name(), "room-" + id,
                Timestamp.from(Instant.now()), Timestamp.from(Instant.now()));
        insertedClasses.add(id);
    }

    @Test
    void v9MigrationAppliesSuccessfully() {
        List<String> versions = jdbcTemplate.queryForList(
                "SELECT version FROM flyway_schema_history WHERE version = '9' ORDER BY installed_rank",
                String.class);
        assertThat(versions).containsExactly("9");

        boolean tableExists = jdbcTemplate.queryForObject(
                "SELECT to_regclass('public.live_class_recordings') IS NOT NULL", Boolean.class);
        assertThat(tableExists).isTrue();
    }

    @Test
    void tableHasExpectedColumns() {
        insertClass(CLASS_A, UUID.fromString("650e8400-e29b-41d4-a716-446655440000"));

        List<String> columns = jdbcTemplate.queryForList(
                "SELECT column_name FROM information_schema.columns " +
                        "WHERE table_name = 'live_class_recordings' ORDER BY ordinal_position",
                String.class);

        assertThat(columns).containsExactly(
                "id", "live_class_id", "egress_id", "status", "file_name", "storage_key",
                "content_type", "file_size_bytes", "duration_seconds", "started_at",
                "ended_at", "failure_reason", "created_at", "updated_at");
    }

    @Test
    void egressIdCanInitiallyBeNull() {
        insertClass(CLASS_A, UUID.fromString("650e8400-e29b-41d4-a716-446655440000"));
        insertClass(CLASS_B, UUID.fromString("650e8400-e29b-41d4-a716-446655440000"));

        // A STARTING record is created before Node returns the Egress ID, so
        // the egress_id must be nullable. One per class is allowed.
        LiveClassRecording r1 = new LiveClassRecording();
        r1.setLiveClassId(CLASS_A);
        r1.setStatus(RecordingStatus.STARTING);
        LiveClassRecording saved1 = recordingRepository.save(r1);
        assertThat(saved1.getId()).isNotNull();
        assertThat(saved1.getEgressId()).isNull();

        LiveClassRecording r2 = new LiveClassRecording();
        r2.setLiveClassId(CLASS_B);
        r2.setStatus(RecordingStatus.STARTING);
        LiveClassRecording saved2 = recordingRepository.save(r2);
        assertThat(saved2.getEgressId()).isNull();
        assertThat(saved2.getId()).isNotEqualTo(saved1.getId());
    }

    @Test
    void duplicateNonNullEgressIdIsRejected() {
        insertClass(CLASS_A, UUID.fromString("650e8400-e29b-41d4-a716-446655440000"));

        LiveClassRecording r1 = new LiveClassRecording();
        r1.setLiveClassId(CLASS_A);
        r1.setStatus(RecordingStatus.COMPLETED);
        r1.setEgressId("egress-unique-1");
        recordingRepository.save(r1);

        LiveClassRecording r2 = new LiveClassRecording();
        r2.setLiveClassId(CLASS_A);
        r2.setStatus(RecordingStatus.COMPLETED);
        r2.setEgressId("egress-unique-1");

        assertThatThrownBy(() -> recordingRepository.save(r2))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void partialUniqueIndexPreventsMultipleActiveLifecyclesPerClass() {
        insertClass(CLASS_A, UUID.fromString("650e8400-e29b-41d4-a716-446655440000"));
        insertClass(CLASS_B, UUID.fromString("650e8400-e29b-41d4-a716-446655440000"));

        LiveClassRecording activeA = new LiveClassRecording();
        activeA.setLiveClassId(CLASS_A);
        activeA.setStatus(RecordingStatus.ACTIVE);
        recordingRepository.save(activeA);

        // A second active lifecycle for the same class is rejected.
        LiveClassRecording duplicateA = new LiveClassRecording();
        duplicateA.setLiveClassId(CLASS_A);
        duplicateA.setStatus(RecordingStatus.STARTING);
        assertThatThrownBy(() -> recordingRepository.save(duplicateA))
                .isInstanceOf(DataIntegrityViolationException.class);

        // ...but another class may have its own active lifecycle.
        LiveClassRecording activeB = new LiveClassRecording();
        activeB.setLiveClassId(CLASS_B);
        activeB.setStatus(RecordingStatus.ACTIVE);
        recordingRepository.save(activeB);

        // Completed recordings are not part of the active lifecycle.
        LiveClassRecording completedA = new LiveClassRecording();
        completedA.setLiveClassId(CLASS_A);
        completedA.setStatus(RecordingStatus.COMPLETED);
        completedA.setEgressId("egress-completed-a");
        recordingRepository.save(completedA);
    }

    @Test
    void foreignKeyReferencesLiveClasses() {
        assertThatThrownBy(() -> {
            LiveClassRecording r = new LiveClassRecording();
            r.setLiveClassId(UUID.randomUUID());
            r.setStatus(RecordingStatus.STARTING);
            recordingRepository.save(r);
        }).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void repositoryQueriesWork() {
        insertClass(CLASS_A, UUID.fromString("650e8400-e29b-41d4-a716-446655440000"));
        insertClass(CLASS_B, UUID.fromString("650e8400-e29b-41d4-a716-446655440000"));

        LiveClassRecording started = new LiveClassRecording();
        started.setLiveClassId(CLASS_A);
        started.setStatus(RecordingStatus.STARTING);
        started = recordingRepository.save(started);

        LiveClassRecording active = new LiveClassRecording();
        active.setLiveClassId(CLASS_B);
        active.setStatus(RecordingStatus.ACTIVE);
        active.setEgressId("egress-repo-1");
        active = recordingRepository.save(active);

        // COMPLETED recordings are not part of the active lifecycle, so a
        // second COMPLETED recording for the same class is allowed.
        LiveClassRecording completedA = new LiveClassRecording();
        completedA.setLiveClassId(CLASS_A);
        completedA.setStatus(RecordingStatus.COMPLETED);
        completedA.setEgressId("egress-completed-a");
        recordingRepository.save(completedA);

        List<LiveClassRecording> byClass =
                recordingRepository.findByLiveClassIdOrderByCreatedAtDesc(CLASS_A);
        assertThat(byClass).hasSize(2);

        assertThat(recordingRepository.findByIdAndLiveClassId(started.getId(), CLASS_A))
                .isPresent();
        assertThat(recordingRepository.findByIdAndLiveClassId(started.getId(), CLASS_A)
                .get().getStatus()).isEqualTo(RecordingStatus.STARTING);
        assertThat(recordingRepository.findByIdAndLiveClassId(started.getId(), UUID.randomUUID()))
                .isEmpty();

        assertThat(recordingRepository.findByEgressId("egress-repo-1"))
                .isPresent();
        assertThat(recordingRepository.findByEgressId("egress-repo-1").get().getId())
                .isEqualTo(active.getId());
        assertThat(recordingRepository.findByEgressId("egress-missing")).isEmpty();

        assertThat(recordingRepository.existsByLiveClassIdAndStatusIn(
                        CLASS_A, List.of(RecordingStatus.STARTING, RecordingStatus.ACTIVE,
                                RecordingStatus.STOPPING))).isTrue();
        assertThat(recordingRepository.existsByLiveClassIdAndStatusIn(
                        CLASS_B, List.of(RecordingStatus.STARTING))).isFalse();
    }

    @Test
    void indexesAndConstraintsExist() {
        List<String> indexes = jdbcTemplate.queryForList(
                "SELECT indexname FROM pg_indexes WHERE tablename = 'live_class_recordings'",
                String.class);
        assertThat(indexes).contains(
                "idx_live_class_recordings_class",
                "idx_live_class_recordings_status",
                "uq_live_class_recordings_egress_id",
                "idx_live_class_recordings_active_one_per_class");

        String egressIndexDef = jdbcTemplate.queryForObject(
                "SELECT indexdef FROM pg_indexes WHERE indexname = 'uq_live_class_recordings_egress_id'",
                String.class);
        assertThat(egressIndexDef).contains("egress_id IS NOT NULL");

        String activeIndexDef = jdbcTemplate.queryForObject(
                "SELECT indexdef FROM pg_indexes WHERE indexname = 'idx_live_class_recordings_active_one_per_class'",
                String.class);
        assertThat(activeIndexDef).contains("live_class_id")
                .contains("STARTING").contains("ACTIVE").contains("STOPPING");

        boolean hasFk = jdbcTemplate.queryForObject(
                "SELECT count(*) > 0 FROM pg_constraint " +
                        "WHERE conrelid = 'live_class_recordings'::regclass AND contype = 'f'",
                Boolean.class);
        assertThat(hasFk).isTrue();

        boolean hasStatusCheck = jdbcTemplate.queryForObject(
                "SELECT count(*) > 0 FROM pg_constraint " +
                        "WHERE conrelid = 'live_class_recordings'::regclass " +
                        "AND pg_get_constraintdef(oid) LIKE '%STARTING%'",
                Boolean.class);
        assertThat(hasStatusCheck).isTrue();
    }

    @Test
    void v10MigrationAppliesAfterV9() {
        List<String> versions = jdbcTemplate.queryForList(
                "SELECT version FROM flyway_schema_history " +
                        "WHERE version IN ('9','10') ORDER BY installed_rank",
                String.class);
        assertThat(versions).containsExactly("9", "10");
    }

    @Test
    void foreignKeyUsesOnDeleteRestrict() {
        insertClass(CLASS_A, UUID.fromString("650e8400-e29b-41d4-a716-446655440000"));

        LiveClassRecording recording = new LiveClassRecording();
        recording.setLiveClassId(CLASS_A);
        recording.setStatus(RecordingStatus.STARTING);
        LiveClassRecording saved = recordingRepository.save(recording);
        assertThat(saved.getId()).isNotNull();

        // The foreign key constraint name created by V9.
        String fkDef = jdbcTemplate.queryForObject(
                "SELECT pg_get_constraintdef(oid) FROM pg_constraint " +
                        "WHERE conname = 'live_class_recordings_live_class_id_fkey'",
                String.class);
        assertThat(fkDef).contains("ON DELETE RESTRICT");

        // Attempting to delete a live class with recording metadata must fail.
        assertThatThrownBy(() -> jdbcTemplate.update(
                "DELETE FROM live_classes WHERE id = ?", CLASS_A))
                .isInstanceOf(DataIntegrityViolationException.class);

        // Recording metadata remains present after the rejected deletion.
        assertThat(recordingRepository.findById(saved.getId())).isPresent();
        assertThat(recordingRepository.findById(saved.getId()).get().getStatus())
                .isEqualTo(RecordingStatus.STARTING);
    }

    @Test
    void recognizedConstraintsAreIdentifiedFromRealDatabaseViolations() {
        insertClass(CLASS_A, UUID.fromString("650e8400-e29b-41d4-a716-446655440000"));

        // Insert an active recording via direct SQL.
        jdbcTemplate.update(
                "INSERT INTO live_class_recordings (id, live_class_id, status) VALUES (?, ?, 'ACTIVE')",
                UUID.randomUUID(), CLASS_A);

        // 1. Partial unique index violation → recognized as recording conflict.
        DataIntegrityViolationException activeViolation = expectDataIntegrityViolation(() ->
                jdbcTemplate.update(
                        "INSERT INTO live_class_recordings (id, live_class_id, status) VALUES (?, ?, 'STARTING')",
                        UUID.randomUUID(), CLASS_A));
        assertThat(recordingService.isRecognizedRecordingConstraint(activeViolation)).isTrue();
        assertThat(LiveClassRecordingService.extractConstraintName(activeViolation))
                .isEqualTo("idx_live_class_recordings_active_one_per_class");

        // 2. Egress ID unique violation → recognized as recording conflict.
        jdbcTemplate.update(
                "INSERT INTO live_class_recordings (id, live_class_id, status, egress_id) VALUES (?, ?, 'COMPLETED', 'egress-unique-1')",
                UUID.randomUUID(), CLASS_A);
        DataIntegrityViolationException egressViolation = expectDataIntegrityViolation(() ->
                jdbcTemplate.update(
                        "INSERT INTO live_class_recordings (id, live_class_id, status, egress_id) VALUES (?, ?, 'COMPLETED', 'egress-unique-1')",
                        UUID.randomUUID(), CLASS_A));
        assertThat(recordingService.isRecognizedRecordingConstraint(egressViolation)).isTrue();
        assertThat(LiveClassRecordingService.extractConstraintName(egressViolation))
                .isEqualTo("uq_live_class_recordings_egress_id");

        // 3. CHECK constraint violation → NOT recognized as recording conflict.
        DataIntegrityViolationException checkViolation = expectDataIntegrityViolation(() ->
                jdbcTemplate.update(
                        "INSERT INTO live_class_recordings (id, live_class_id, status) VALUES (?, ?, 'INVALID_STATUS')",
                        UUID.randomUUID(), CLASS_A));
        assertThat(recordingService.isRecognizedRecordingConstraint(checkViolation)).isFalse();

        // 4. Foreign key violation → NOT recognized as recording conflict.
        DataIntegrityViolationException fkViolation = expectDataIntegrityViolation(() ->
                jdbcTemplate.update(
                        "INSERT INTO live_class_recordings (id, live_class_id, status) VALUES (?, ?, 'STARTING')",
                        UUID.randomUUID(), UUID.randomUUID()));
        assertThat(recordingService.isRecognizedRecordingConstraint(fkViolation)).isFalse();
    }

    private DataIntegrityViolationException expectDataIntegrityViolation(Runnable action) {
        try {
            action.run();
            throw new AssertionError("Expected DataIntegrityViolationException");
        } catch (DataIntegrityViolationException ex) {
            return ex;
        }
    }
}
