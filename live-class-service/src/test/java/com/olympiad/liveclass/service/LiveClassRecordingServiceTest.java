package com.olympiad.liveclass.service;

import com.olympiad.liveclass.dto.LiveClassRecordingResponse;
import com.olympiad.liveclass.entity.LiveClass;
import com.olympiad.liveclass.entity.LiveClassRecording;
import com.olympiad.liveclass.enums.LiveClassStatus;
import com.olympiad.liveclass.enums.RecordingStatus;
import com.olympiad.liveclass.exception.NodeUnavailableException;
import com.olympiad.liveclass.exception.RecordingConflictException;
import com.olympiad.liveclass.exception.ResourceNotFoundException;
import com.olympiad.liveclass.integration.node.NodeClassroomClient;
import com.olympiad.liveclass.repository.LiveClassRecordingRepository;
import com.olympiad.liveclass.repository.LiveClassRepository;
import com.olympiad.liveclass.security.LiveClassPrincipal;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.postgresql.util.PSQLException;
import org.postgresql.util.ServerErrorMessage;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatusCode;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClientException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LiveClassRecordingServiceTest {

    private static final UUID CLASS_ID =
            UUID.fromString("550e8400-e29b-41d4-a716-446655440000");
    private static final UUID OTHER_CLASS_ID =
            UUID.fromString("550e8400-e29b-41d4-a716-446655440001");
    private static final UUID COURSE_ID =
            UUID.fromString("550e8400-e29b-41d4-a716-446655440002");
    private static final UUID RECORDING_ID =
            UUID.fromString("550e8400-e29b-41d4-a716-446655440003");

    private static final UUID TEACHER_ID =
            UUID.fromString("650e8400-e29b-41d4-a716-446655440000");
    private static final UUID STUDENT_ID =
            UUID.fromString("750e8400-e29b-41d4-a716-446655440000");
    private static final UUID ADMIN_ID =
            UUID.fromString("850e8400-e29b-41d4-a716-446655440000");
    private static final UUID OTHER_TEACHER_ID =
            UUID.fromString("950e8400-e29b-41d4-a716-446655440000");

    @Mock
    private LiveClassRepository liveClassRepository;

    @Mock
    private LiveClassRecordingRepository recordingRepository;

    @Mock
    private LiveClassService liveClassService;

    @Mock
    private NodeClassroomClient nodeClassroomClient;

    private LiveClassRecordingService service;

    @BeforeEach
    void setUp() {
        service = new LiveClassRecordingService(
                liveClassRepository, recordingRepository, liveClassService, nodeClassroomClient);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private LiveClass scheduledClass(UUID teacherId) {
        LiveClass cls = new LiveClass();
        cls.setCourseId(COURSE_ID);
        cls.setTeacherId(teacherId);
        cls.setTitle("Test Class");
        cls.setScheduledStart(Instant.now().plusSeconds(600));
        cls.setScheduledEnd(Instant.now().plusSeconds(7200));
        cls.setStatus(LiveClassStatus.SCHEDULED);
        cls.setRoomName("test-room");
        return cls;
    }

    private LiveClass pastClass(UUID teacherId) {
        LiveClass cls = scheduledClass(teacherId);
        cls.setScheduledStart(Instant.now().minusSeconds(7200));
        cls.setScheduledEnd(Instant.now().minusSeconds(3600));
        return cls;
    }

    private LiveClassPrincipal teacherPrincipal() {
        return new LiveClassPrincipal(TEACHER_ID.toString(), "teacher@test.com", Set.of("TEACHER"));
    }

    private LiveClassPrincipal otherTeacherPrincipal() {
        return new LiveClassPrincipal(OTHER_TEACHER_ID.toString(), "other-teacher@test.com", Set.of("TEACHER"));
    }

    private LiveClassPrincipal adminPrincipal() {
        return new LiveClassPrincipal(ADMIN_ID.toString(), "admin@test.com", Set.of("ADMIN"));
    }

    private LiveClassPrincipal studentPrincipal() {
        return new LiveClassPrincipal(STUDENT_ID.toString(), "student@test.com", Set.of("STUDENT"));
    }

    private void authenticate(LiveClassPrincipal principal, String... authorities) {
        var auths = java.util.Arrays.stream(authorities)
                .map(org.springframework.security.core.authority.SimpleGrantedAuthority::new)
                .collect(java.util.stream.Collectors.toSet());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null, auths));
    }

    @Test
    void teacherOwnerWithReadPermissionCanListOwnRecordings() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findByLiveClassIdOrderByCreatedAtDesc(CLASS_ID))
                .thenReturn(List.of());

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_READ");

        List<LiveClassRecordingResponse> result =
                service.listRecordings(CLASS_ID, teacherPrincipal());

        assertThat(result).isEmpty();
        verify(recordingRepository).findByLiveClassIdOrderByCreatedAtDesc(CLASS_ID);
    }

    @Test
    void teacherCannotListAnotherTeachersClassRecordings() {
        LiveClass cls = scheduledClass(OTHER_TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_READ");

        assertThatThrownBy(() -> service.listRecordings(CLASS_ID, teacherPrincipal()))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("their own live classes");
    }

    @Test
    void teacherWithoutReadPermissionCannotListRecordings() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));

        authenticate(teacherPrincipal());

        assertThatThrownBy(() -> service.listRecordings(CLASS_ID, teacherPrincipal()))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("LIVE_CLASS_RECORD_READ");
    }

    @Test
    void adminCanListRecordingsForAnyClass() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findByLiveClassIdOrderByCreatedAtDesc(CLASS_ID))
                .thenReturn(List.of());

        authenticate(adminPrincipal());

        assertThat(service.listRecordings(CLASS_ID, adminPrincipal())).isEmpty();
    }

    @Test
    void studentWithReplayPermissionAssignedToClassCanListRecordings() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findByLiveClassIdOrderByCreatedAtDesc(CLASS_ID))
                .thenReturn(List.of());
        doNothing().when(liveClassService).ensureStudentCanAccess(CLASS_ID, STUDENT_ID);

        authenticate(studentPrincipal(), "LIVE_CLASS_REPLAY");

        assertThat(service.listRecordings(CLASS_ID, studentPrincipal())).isEmpty();
        verify(liveClassService).ensureStudentCanAccess(CLASS_ID, STUDENT_ID);
    }

    @Test
    void studentWithReplayPermissionEnrolledInCourseCanListRecordings() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findByLiveClassIdOrderByCreatedAtDesc(CLASS_ID))
                .thenReturn(List.of());
        doNothing().when(liveClassService).ensureStudentCanAccess(CLASS_ID, STUDENT_ID);

        authenticate(studentPrincipal(), "LIVE_CLASS_REPLAY");

        assertThat(service.listRecordings(CLASS_ID, studentPrincipal())).isEmpty();
        verify(liveClassService).ensureStudentCanAccess(CLASS_ID, STUDENT_ID);
    }

    @Test
    void studentWithReplayPermissionButNotAssignedOrEnrolledReceives403() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        doThrow(new AccessDeniedException("The student is not assigned to this live class"))
                .when(liveClassService).ensureStudentCanAccess(CLASS_ID, STUDENT_ID);

        authenticate(studentPrincipal(), "LIVE_CLASS_REPLAY");

        assertThatThrownBy(() -> service.listRecordings(CLASS_ID, studentPrincipal()))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("not assigned");
    }

    @Test
    void studentWithoutReplayPermissionCannotListRecordings() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));

        authenticate(studentPrincipal());

        assertThatThrownBy(() -> service.listRecordings(CLASS_ID, studentPrincipal()))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("LIVE_CLASS_REPLAY");
    }

    @Test
    void studentCanListRecordingsAfterClassHasEnded() {
        LiveClass cls = pastClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findByLiveClassIdOrderByCreatedAtDesc(CLASS_ID))
                .thenReturn(List.of());
        doNothing().when(liveClassService).ensureStudentCanAccess(CLASS_ID, STUDENT_ID);

        authenticate(studentPrincipal(), "LIVE_CLASS_REPLAY");

        assertThat(service.listRecordings(CLASS_ID, studentPrincipal())).isEmpty();
        verify(liveClassService).ensureStudentCanAccess(CLASS_ID, STUDENT_ID);
    }

    @Test
    void unknownClassReturns404() {
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.empty());
        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_READ");

        assertThatThrownBy(() -> service.listRecordings(CLASS_ID, teacherPrincipal()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void teacherOwnerCanGetOwnRecording() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.COMPLETED);
        recording.setFileName("session.mp4");

        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findByIdAndLiveClassId(RECORDING_ID, CLASS_ID))
                .thenReturn(Optional.of(recording));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_READ");

        LiveClassRecordingResponse result =
                service.getRecording(CLASS_ID, RECORDING_ID, teacherPrincipal());

        assertThat(result.recordingId()).isEqualTo(RECORDING_ID);
        assertThat(result.liveClassId()).isEqualTo(CLASS_ID);
        assertThat(result.status()).isEqualTo(RecordingStatus.COMPLETED);
        assertThat(result.fileName()).isEqualTo("session.mp4");
    }

    @Test
    void teacherCannotGetRecordingOfAnotherTeachersClass() {
        LiveClass cls = scheduledClass(OTHER_TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_READ");

        assertThatThrownBy(() ->
                service.getRecording(CLASS_ID, RECORDING_ID, teacherPrincipal()))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void studentKnowingRecordingUuidCannotAccessUnassignedClass() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        doThrow(new AccessDeniedException("The student is not assigned to this live class"))
                .when(liveClassService).ensureStudentCanAccess(CLASS_ID, STUDENT_ID);

        authenticate(studentPrincipal(), "LIVE_CLASS_REPLAY");

        assertThatThrownBy(() ->
                service.getRecording(CLASS_ID, RECORDING_ID, studentPrincipal()))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void unknownRecordingReturns404() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findByIdAndLiveClassId(RECORDING_ID, CLASS_ID))
                .thenReturn(Optional.empty());

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_READ");

        assertThatThrownBy(() ->
                service.getRecording(CLASS_ID, RECORDING_ID, teacherPrincipal()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void teacherOwnerCanStartRecordingWithNodeEgressId() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        cls.setRoomName("test-room");
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findFirstByLiveClassIdAndStatusInOrderByStartedAtDesc(any(), any()))
                .thenReturn(Optional.empty());
        LiveClassRecording started = new LiveClassRecording();
        started.setId(RECORDING_ID);
        started.setLiveClassId(CLASS_ID);
        started.setStatus(RecordingStatus.STARTING);
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(started);
        when(nodeClassroomClient.startRecording(eq(RECORDING_ID), eq(CLASS_ID), eq("test-room")))
                .thenReturn(Map.of("egressId", "egress-123", "status", "STARTING"));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        LiveClassRecording result = service.startRecording(CLASS_ID, teacherPrincipal());

        assertThat(result.getStatus()).isEqualTo(RecordingStatus.STARTING);
        assertThat(result.getEgressId()).isEqualTo("egress-123");
        assertThat(result.getLiveClassId()).isEqualTo(CLASS_ID);
        assertThat(result.getStartedAt()).isNull();
        verify(nodeClassroomClient).startRecording(eq(RECORDING_ID), eq(CLASS_ID), eq("test-room"));
    }

    @Test
    void teacherOwnerCanStartRecordingNodeUnavailableMarksFailed() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        cls.setRoomName("test-room");
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findFirstByLiveClassIdAndStatusInOrderByStartedAtDesc(any(), any()))
                .thenReturn(Optional.empty());
        LiveClassRecording started = new LiveClassRecording();
        started.setId(RECORDING_ID);
        started.setLiveClassId(CLASS_ID);
        started.setStatus(RecordingStatus.STARTING);
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(started);
        when(nodeClassroomClient.startRecording(eq(RECORDING_ID), eq(CLASS_ID), eq("test-room")))
                .thenThrow(new HttpServerErrorException(HttpStatusCode.valueOf(503)));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        assertThatThrownBy(() -> service.startRecording(CLASS_ID, teacherPrincipal()))
                .isInstanceOf(NodeUnavailableException.class)
                .isNotInstanceOf(AccessDeniedException.class);
        // Recording should be marked FAILED, not left STARTING.
        verify(recordingRepository, times(2)).saveAndFlush(any(LiveClassRecording.class));
    }

    @Test
    void teacherOwnerCanStartRecordingNodeTimeoutMarksFailed() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        cls.setRoomName("test-room");
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findFirstByLiveClassIdAndStatusInOrderByStartedAtDesc(any(), any()))
                .thenReturn(Optional.empty());
        LiveClassRecording started = new LiveClassRecording();
        started.setId(RECORDING_ID);
        started.setLiveClassId(CLASS_ID);
        started.setStatus(RecordingStatus.STARTING);
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(started);
        when(nodeClassroomClient.startRecording(eq(RECORDING_ID), eq(CLASS_ID), eq("test-room")))
                .thenThrow(new org.springframework.web.client.ResourceAccessException(
                        "Connection refused", new java.net.ConnectException("refused")));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        assertThatThrownBy(() -> service.startRecording(CLASS_ID, teacherPrincipal()))
                .isInstanceOf(com.olympiad.liveclass.exception.RecordingPendingReconciliationException.class)
                .isNotInstanceOf(AccessDeniedException.class);
    }

    @Test
    void teacherOwnerCanStopRecording() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        cls.setRoomName("test-room");
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.ACTIVE);
        recording.setEgressId("egress-123");
        when(recordingRepository.findByIdAndLiveClassId(RECORDING_ID, CLASS_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);
        when(nodeClassroomClient.stopRecording(eq(RECORDING_ID), eq("egress-123")))
                .thenReturn(Map.of("status", "COMPLETED"));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_STOP");

        LiveClassRecording result = service.stopRecording(CLASS_ID, RECORDING_ID, teacherPrincipal());

        assertThat(result.getStatus()).isEqualTo(RecordingStatus.STOPPING);
        assertThat(result.getEndedAt()).isNull();
        verify(nodeClassroomClient).stopRecording(eq(RECORDING_ID), eq("egress-123"));
    }

    @Test
    void stopRecordingNodeUnavailableMarksFailed() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        cls.setRoomName("test-room");
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.ACTIVE);
        recording.setEgressId("egress-123");
        when(recordingRepository.findByIdAndLiveClassId(RECORDING_ID, CLASS_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);
        when(nodeClassroomClient.stopRecording(eq(RECORDING_ID), eq("egress-123")))
                .thenThrow(new HttpServerErrorException(HttpStatusCode.valueOf(503)));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_STOP");

        assertThatThrownBy(() -> service.stopRecording(CLASS_ID, RECORDING_ID, teacherPrincipal()))
                .isInstanceOf(NodeUnavailableException.class);
    }

    @Test
    void stopRecordingNotStoppableState() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.COMPLETED);
        when(recordingRepository.findByIdAndLiveClassId(RECORDING_ID, CLASS_ID))
                .thenReturn(Optional.of(recording));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_STOP");

        assertThatThrownBy(() -> service.stopRecording(CLASS_ID, RECORDING_ID, teacherPrincipal()))
                .isInstanceOf(com.olympiad.liveclass.exception.InvalidRequestException.class);
    }

    @Test
    void stopRecordingAlreadyStoppingReturnsCurrentStateIdempotently() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.STOPPING);
        recording.setEgressId("egress-123");

        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findByIdAndLiveClassId(RECORDING_ID, CLASS_ID))
                .thenReturn(Optional.of(recording));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_STOP");

        LiveClassRecording result = service.stopRecording(CLASS_ID, RECORDING_ID, teacherPrincipal());

        // Idempotent stop: already STOPPING, returned as-is without calling Node.
        assertThat(result).isSameAs(recording);
        assertThat(result.getStatus()).isEqualTo(RecordingStatus.STOPPING);
        verify(nodeClassroomClient, never()).stopRecording(any(), any());
        verify(recordingRepository, never()).saveAndFlush(any(LiveClassRecording.class));
    }

    @Test
    void stopRecordingUnknownRecordingReturns404() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findByIdAndLiveClassId(RECORDING_ID, CLASS_ID))
                .thenReturn(Optional.empty());

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_STOP");

        assertThatThrownBy(() -> service.stopRecording(CLASS_ID, RECORDING_ID, teacherPrincipal()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void stopRecordingWithoutEgressIdMarksFailed() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.STARTING);
        recording.setEgressId(null);
        when(recordingRepository.findByIdAndLiveClassId(RECORDING_ID, CLASS_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_STOP");

        LiveClassRecording result = service.stopRecording(CLASS_ID, RECORDING_ID, teacherPrincipal());
        assertThat(result.getStatus()).isEqualTo(RecordingStatus.FAILED);
        assertThat(result.getFailureReason()).contains("No Egress ID");
    }

    @Test
    void processNodeCallbackUpdatesRecordingStatus() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.STARTING);
        recording.setEgressId("egress-123");
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);

        LiveClassRecording result = service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "ACTIVE", null, null, null, null, null);

        assertThat(result.getStatus()).isEqualTo(RecordingStatus.ACTIVE);
        assertThat(result.getStartedAt()).isNotNull();
    }

    @Test
    void processNodeCallbackUnknownRecordingReturns404() {
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "ACTIVE", null, null, null, null, null))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void processNodeCallbackEgressIdMismatch() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.STARTING);
        recording.setEgressId("egress-123");
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));

        assertThatThrownBy(() -> service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-456", "ACTIVE", null, null, null, null, null))
                .isInstanceOf(com.olympiad.liveclass.exception.InvalidRequestException.class);
    }

    @Test
    void processNodeCallbackInvalidStatus() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.STARTING);
        recording.setEgressId("egress-123");
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));

        assertThatThrownBy(() -> service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "INVALID_STATUS", null, null, null, null, null))
                .isInstanceOf(com.olympiad.liveclass.exception.InvalidRequestException.class);
    }

    @Test
    void processNodeCallbackClassIdMismatch() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.STARTING);
        recording.setEgressId("egress-123");
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));

        assertThatThrownBy(() -> service.processNodeCallback(
                OTHER_CLASS_ID, RECORDING_ID, "egress-123", "ACTIVE", null, null, null, null, null))
                .isInstanceOf(com.olympiad.liveclass.exception.InvalidRequestException.class)
                .hasMessageContaining("does not match recording");
    }

    @Test
    void processNodeCallbackInvalidTransition() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.COMPLETED);
        recording.setEgressId("egress-123");
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));

        // COMPLETED -> ACTIVE is not a valid callback transition.
        assertThatThrownBy(() -> service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "ACTIVE", null, null, null, null, null))
                .isInstanceOf(com.olympiad.liveclass.exception.InvalidRequestException.class)
                .hasMessageContaining("Invalid recording transition");
    }

    @Test
    void processNodeCallbackIdempotentSameStatus() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.ACTIVE);
        recording.setEgressId("egress-123");
        recording.setStartedAt(Instant.now());
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);

        // ACTIVE -> ACTIVE should be acknowledged without changes.
        LiveClassRecording result = service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "ACTIVE", null, null, null, null, null);

        assertThat(result.getStatus()).isEqualTo(RecordingStatus.ACTIVE);
        verify(recordingRepository, times(1)).saveAndFlush(any(LiveClassRecording.class));
    }

    @Test
    void processNodeCallbackTerminalStateProtected() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.COMPLETED);
        recording.setEgressId("egress-123");
        recording.setFileName("session.mp4");
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));

        // COMPLETED -> FAILED is not allowed from a terminal state.
        assertThatThrownBy(() -> service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "FAILED", "error", null, null, null, null))
                .isInstanceOf(com.olympiad.liveclass.exception.InvalidRequestException.class)
                .hasMessageContaining("Invalid recording transition");
    }

    @Test
    void processNodeCallbackCompactOverwriteProtection() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.COMPLETED);
        recording.setEgressId("egress-123");
        recording.setFileName("original.mp4");
        recording.setFileSizeBytes(1000L);
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);

        // COMPLETED -> COMPLETED is idempotent; file metadata must not be overwritten.
        LiveClassRecording result = service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "COMPLETED", null,
                "overwritten.mp4", "video/mp4", 9999L, 3600);

        assertThat(result.getStatus()).isEqualTo(RecordingStatus.COMPLETED);
        assertThat(result.getFileName()).isEqualTo("original.mp4");
        assertThat(result.getFileSizeBytes()).isEqualTo(1000L);
    }

    @Test
    void processNodeCallbackCompletedWithoutFileMetadata() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.STOPPING);
        recording.setEgressId("egress-123");
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);

        LiveClassRecording result = service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "COMPLETED", null,
                null, null, null, null);

        assertThat(result.getStatus()).isEqualTo(RecordingStatus.COMPLETED);
        assertThat(result.getEndedAt()).isNotNull();
        assertThat(result.getFileName()).isNull();
        assertThat(result.getFileSizeBytes()).isNull();
    }

    @Test
    void processNodeCallbackCompletedLaterFillsMissingMetadata() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.COMPLETED);
        recording.setEgressId("egress-123");
        recording.setEndedAt(Instant.parse("2026-01-01T11:00:00Z"));
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);

        // First COMPLETED callback had no metadata; second fills it in.
        LiveClassRecording result = service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "COMPLETED", null,
                "session.mp4", "video/mp4", 123456L, 3600);

        assertThat(result.getStatus()).isEqualTo(RecordingStatus.COMPLETED);
        assertThat(result.getFileName()).isEqualTo("session.mp4");
        assertThat(result.getContentType()).isEqualTo("video/mp4");
        assertThat(result.getFileSizeBytes()).isEqualTo(123456L);
        assertThat(result.getDurationSeconds()).isEqualTo(3600);
    }

    @Test
    void processNodeCallbackCompletedNullValuesDoNotOverwriteExisting() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.COMPLETED);
        recording.setEgressId("egress-123");
        recording.setFileName("original.mp4");
        recording.setFileSizeBytes(1000L);
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);

        // Duplicate COMPLETED with null/blank values must not overwrite existing metadata.
        LiveClassRecording result = service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "COMPLETED", null,
                null, null, null, null);

        assertThat(result.getFileName()).isEqualTo("original.mp4");
        assertThat(result.getFileSizeBytes()).isEqualTo(1000L);
    }

    @Test
    void processNodeCallbackDuplicateCompletedIdenticalMetadata() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.COMPLETED);
        recording.setEgressId("egress-123");
        recording.setFileName("session.mp4");
        recording.setFileSizeBytes(1000L);
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);

        LiveClassRecording result = service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "COMPLETED", null,
                "session.mp4", "video/mp4", 1000L, 3600);

        assertThat(result.getStatus()).isEqualTo(RecordingStatus.COMPLETED);
        assertThat(result.getFileName()).isEqualTo("session.mp4");
        assertThat(result.getFileSizeBytes()).isEqualTo(1000L);
    }

    @Test
    void processNodeCallbackCompletedCannotTransitionBackToActive() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.COMPLETED);
        recording.setEgressId("egress-123");
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));

        assertThatThrownBy(() -> service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "ACTIVE", null, null, null, null, null))
                .isInstanceOf(com.olympiad.liveclass.exception.InvalidRequestException.class)
                .hasMessageContaining("Invalid recording transition");
    }

    @Test
    void processNodeCallbackFailedCannotTransitionToCompleted() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.FAILED);
        recording.setEgressId("egress-123");
        recording.setFailureReason("encoder error");
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));

        assertThatThrownBy(() -> service.processNodeCallback(
                CLASS_ID, RECORDING_ID, "egress-123", "COMPLETED", null,
                "session.mp4", "video/mp4", 1000L, 3600))
                .isInstanceOf(com.olympiad.liveclass.exception.InvalidRequestException.class)
                .hasMessageContaining("Invalid recording transition");
    }

    @Test
    void teacherCannotStartRecordingForAnotherTeachersClass() {
        LiveClass cls = scheduledClass(OTHER_TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        assertThatThrownBy(() -> service.startRecording(CLASS_ID, teacherPrincipal()))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void teacherWithoutStartPermissionCannotStartRecording() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_READ");

        assertThatThrownBy(() -> service.startRecording(CLASS_ID, teacherPrincipal()))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("LIVE_CLASS_RECORD_START");
    }

    @Test
    void studentCannotStartRecording() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));

        authenticate(studentPrincipal(), "LIVE_CLASS_RECORD_START");

        assertThatThrownBy(() -> service.startRecording(CLASS_ID, studentPrincipal()))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void adminCanStartRecordingForAnyClass() {
        // Administrator follows the existing admin policy: no ownership or
        // per-user recording permission check is required for admins.
        LiveClass cls = scheduledClass(OTHER_TEACHER_ID);
        cls.setRoomName("test-room");
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findFirstByLiveClassIdAndStatusInOrderByStartedAtDesc(any(), any()))
                .thenReturn(Optional.empty());
        LiveClassRecording started = new LiveClassRecording();
        started.setId(RECORDING_ID);
        started.setLiveClassId(CLASS_ID);
        started.setStatus(RecordingStatus.STARTING);
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(started);
        when(nodeClassroomClient.startRecording(eq(RECORDING_ID), eq(CLASS_ID), eq("test-room")))
                .thenReturn(Map.of("egressId", "egress-admin", "status", "STARTING"));

        authenticate(adminPrincipal());

        LiveClassRecording result = service.startRecording(CLASS_ID, adminPrincipal());

        assertThat(result.getStatus()).isEqualTo(RecordingStatus.STARTING);
        assertThat(result.getEgressId()).isEqualTo("egress-admin");
        assertThat(result.getLiveClassId()).isEqualTo(CLASS_ID);
        verify(nodeClassroomClient).startRecording(eq(RECORDING_ID), eq(CLASS_ID), eq("test-room"));
    }

    @Test
    void duplicateActiveRecordingReturnsExistingRecordingIdempotently() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        cls.setRoomName("test-room");
        LiveClassRecording existing = new LiveClassRecording();
        existing.setId(RECORDING_ID);
        existing.setLiveClassId(CLASS_ID);
        existing.setStatus(RecordingStatus.ACTIVE);
        existing.setEgressId("egress-123");

        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findFirstByLiveClassIdAndStatusInOrderByStartedAtDesc(
                eq(CLASS_ID), anyList())).thenReturn(Optional.of(existing));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        LiveClassRecording result = service.startRecording(CLASS_ID, teacherPrincipal());

        // Idempotent: the existing ACTIVE recording is returned, no duplicate Egress.
        assertThat(result).isSameAs(existing);
        assertThat(result.getStatus()).isEqualTo(RecordingStatus.ACTIVE);
        verify(nodeClassroomClient, never()).startRecording(any(), any(), any());
        verify(recordingRepository, never()).save(any(LiveClassRecording.class));
    }

    @Test
    void staleStartingRecordingReconciledToFailedWhenEgressGone() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.STARTING);
        recording.setEgressId("egress-stale");

        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findByIdAndLiveClassId(RECORDING_ID, CLASS_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);
        when(nodeClassroomClient.getEgressStatus("egress-stale")).thenReturn(Optional.empty());

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        LiveClassRecording result = service.reconcileRecording(CLASS_ID, RECORDING_ID, teacherPrincipal());

        assertThat(result.getStatus()).isEqualTo(RecordingStatus.FAILED);
        assertThat(result.getEndedAt()).isNotNull();
        assertThat(result.getFailureReason()).contains("no longer running");
    }

    @Test
    void staleStartingRecordingReconciledToCompletedWhenEgressComplete() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.STARTING);
        recording.setEgressId("egress-stale");

        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findByIdAndLiveClassId(RECORDING_ID, CLASS_ID))
                .thenReturn(Optional.of(recording));
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenReturn(recording);
        when(nodeClassroomClient.getEgressStatus("egress-stale")).thenReturn(
                Optional.of(Map.of("status", "COMPLETED", "fileName", "session.mp4",
                        "contentType", "video/mp4", "fileSizeBytes", 12345L, "durationSeconds", 300)));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        LiveClassRecording result = service.reconcileRecording(CLASS_ID, RECORDING_ID, teacherPrincipal());

        assertThat(result.getStatus()).isEqualTo(RecordingStatus.COMPLETED);
        assertThat(result.getFileName()).isEqualTo("session.mp4");
        assertThat(result.getContentType()).isEqualTo("video/mp4");
        assertThat(result.getFileSizeBytes()).isEqualTo(12345L);
        assertThat(result.getDurationSeconds()).isEqualTo(300);
    }

    @Test
    void startedRecordingWithActiveEgressIsReturnedNotDuplicated() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        cls.setRoomName("test-room");
        LiveClassRecording existing = new LiveClassRecording();
        existing.setId(RECORDING_ID);
        existing.setLiveClassId(CLASS_ID);
        existing.setStatus(RecordingStatus.STARTING);
        existing.setEgressId("egress-live");

        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findFirstByLiveClassIdAndStatusInOrderByStartedAtDesc(any(), any()))
                .thenReturn(Optional.of(existing));
        when(nodeClassroomClient.getEgressStatus("egress-live")).thenReturn(
                Optional.of(Map.of("status", "ACTIVE")));

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        LiveClassRecording result = service.startRecording(CLASS_ID, teacherPrincipal());

        assertThat(result).isSameAs(existing);
        assertThat(result.getStatus()).isEqualTo(RecordingStatus.STARTING);
        verify(nodeClassroomClient, never()).startRecording(any(), any(), any());
    }

    @Test
    void unknownClassStartReturns404() {
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.empty());
        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        assertThatThrownBy(() -> service.startRecording(CLASS_ID, teacherPrincipal()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void startRecordingTranslatesConcurrentActiveLifecycleViolationTo409() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findFirstByLiveClassIdAndStatusInOrderByStartedAtDesc(any(), any()))
                .thenReturn(Optional.empty());
        DataIntegrityViolationException div = recordingConstraintViolation(
                "idx_live_class_recordings_active_one_per_class");
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenThrow(div);

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        assertThatThrownBy(() -> service.startRecording(CLASS_ID, teacherPrincipal()))
                .isInstanceOf(RecordingConflictException.class)
                .hasMessageContaining("already in an active lifecycle");
        verify(recordingRepository).saveAndFlush(any(LiveClassRecording.class));
        verify(recordingRepository, never()).save(any(LiveClassRecording.class));
    }

    @Test
    void associateEgressIdTranslatesDuplicateEgressIdTo409() {
        LiveClassRecording existing = new LiveClassRecording();
        existing.setId(RECORDING_ID);
        existing.setLiveClassId(CLASS_ID);
        existing.setStatus(RecordingStatus.STARTING);
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(existing));
        DataIntegrityViolationException div = recordingConstraintViolation(
                "uq_live_class_recordings_egress_id");
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenThrow(div);

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        assertThatThrownBy(() -> service.associateEgressId(RECORDING_ID, "egress-dup"))
                .isInstanceOf(RecordingConflictException.class)
                .hasMessageContaining("already in use");
        verify(recordingRepository).saveAndFlush(any(LiveClassRecording.class));
    }

    @Test
    void startRecordingCheckConstraintViolationIsNotTranslatedTo409() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findFirstByLiveClassIdAndStatusInOrderByStartedAtDesc(any(), any()))
                .thenReturn(Optional.empty());
        // A CHECK constraint violation is NOT a recognized recording conflict.
        DataIntegrityViolationException div = recordingConstraintViolation(
                "chk_live_class_recording_status");
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenThrow(div);

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        assertThatThrownBy(() -> service.startRecording(CLASS_ID, teacherPrincipal()))
                .isInstanceOf(DataIntegrityViolationException.class)
                .isSameAs(div);
        verify(recordingRepository).saveAndFlush(any(LiveClassRecording.class));
    }

    @Test
    void startRecordingForeignKeyViolationIsNotTranslatedTo409() {
        LiveClass cls = scheduledClass(TEACHER_ID);
        when(liveClassRepository.findById(CLASS_ID)).thenReturn(Optional.of(cls));
        when(recordingRepository.findFirstByLiveClassIdAndStatusInOrderByStartedAtDesc(any(), any()))
                .thenReturn(Optional.empty());
        // A foreign key violation is NOT a recognized recording conflict.
        DataIntegrityViolationException div = recordingConstraintViolation(
                "live_class_recordings_live_class_id_fkey");
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenThrow(div);

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        assertThatThrownBy(() -> service.startRecording(CLASS_ID, teacherPrincipal()))
                .isInstanceOf(DataIntegrityViolationException.class)
                .isSameAs(div);
    }

    @Test
    void associateEgressIdCheckConstraintViolationIsNotTranslatedTo409() {
        LiveClassRecording existing = new LiveClassRecording();
        existing.setId(RECORDING_ID);
        existing.setLiveClassId(CLASS_ID);
        existing.setStatus(RecordingStatus.STARTING);
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(existing));
        DataIntegrityViolationException div = recordingConstraintViolation(
                "chk_live_class_recording_status");
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenThrow(div);

        authenticate(teacherPrincipal(), "LIVE_CLASS_RECORD_START");

        assertThatThrownBy(() -> service.associateEgressId(RECORDING_ID, "egress-dup"))
                .isInstanceOf(DataIntegrityViolationException.class)
                .isSameAs(div);
    }

    @Test
    void saveConflictSafeTranslatesRecognizedConstraintTo409() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.ACTIVE);
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));
        DataIntegrityViolationException div = recordingConstraintViolation(
                "idx_live_class_recordings_active_one_per_class");
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenThrow(div);

        assertThatThrownBy(() -> service.markActive(RECORDING_ID))
                .isInstanceOf(RecordingConflictException.class);
    }

    @Test
    void saveConflictSafeUnrecognizedConstraintIsRethrown() {
        LiveClassRecording recording = new LiveClassRecording();
        recording.setId(RECORDING_ID);
        recording.setLiveClassId(CLASS_ID);
        recording.setStatus(RecordingStatus.ACTIVE);
        when(recordingRepository.findById(RECORDING_ID))
                .thenReturn(Optional.of(recording));
        DataIntegrityViolationException div = recordingConstraintViolation(
                "chk_live_class_recording_status");
        when(recordingRepository.saveAndFlush(any(LiveClassRecording.class))).thenThrow(div);

        assertThatThrownBy(() -> service.markActive(RECORDING_ID))
                .isInstanceOf(DataIntegrityViolationException.class)
                .isSameAs(div);
    }

    private DataIntegrityViolationException recordingConstraintViolation(String constraintName) {
        ServerErrorMessage serverErrorMessage = mock(ServerErrorMessage.class);
        when(serverErrorMessage.getConstraint()).thenReturn(constraintName);
        PSQLException psqlException = mock(PSQLException.class);
        when(psqlException.getServerErrorMessage()).thenReturn(serverErrorMessage);
        return new DataIntegrityViolationException(
                "duplicate key violates unique constraint \"" + constraintName + "\"",
                psqlException);
    }

    @Test
    void unauthenticatedPrincipalIsRejected() {
        assertThatThrownBy(() -> service.listRecordings(CLASS_ID, null))
                .isInstanceOf(AccessDeniedException.class);
    }
}
