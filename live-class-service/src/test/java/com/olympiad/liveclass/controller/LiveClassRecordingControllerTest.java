package com.olympiad.liveclass.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.olympiad.liveclass.dto.LiveClassRecordingResponse;
import com.olympiad.liveclass.enums.RecordingStatus;
import com.olympiad.liveclass.exception.NodeUnavailableException;
import com.olympiad.liveclass.exception.RecordingConflictException;
import com.olympiad.liveclass.exception.ResourceNotFoundException;
import com.olympiad.liveclass.security.LiveClassPrincipal;
import com.olympiad.liveclass.service.LiveClassRecordingService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Direct-invocation tests for the recording controller. The full
 * {@code @WebMvcTest} slice is unavailable in this build environment
 * (incomplete starter jars), so authorization is covered by
 * {@link com.olympiad.liveclass.service.LiveClassRecordingServiceTest}
 * and this test verifies controller mapping, DTO content, and exception
 * propagation (the {@code @ResponseStatus} annotations on the exception
 * types map these to 403/404/409 by the existing exception handlers).
 */
class LiveClassRecordingControllerTest {

    private static final UUID CLASS_ID =
            UUID.fromString("550e8400-e29b-41d4-a716-446655440000");
    private static final UUID RECORDING_ID =
            UUID.fromString("550e8400-e29b-41d4-a716-446655440003");

    private final LiveClassRecordingService service = mock(LiveClassRecordingService.class);
    private final LiveClassRecordingController controller =
            new LiveClassRecordingController(service);
    private final ObjectMapper objectMapper = new ObjectMapper();

    public LiveClassRecordingControllerTest() {
        objectMapper.registerModule(new JavaTimeModule());
    }

    private LiveClassRecordingResponse response() {
        return new LiveClassRecordingResponse(
                RECORDING_ID,
                CLASS_ID,
                RecordingStatus.COMPLETED,
                "session-1.mp4",
                "video/mp4",
                123456L,
                3600,
                Instant.parse("2026-01-01T10:00:00Z"),
                Instant.parse("2026-01-01T11:00:00Z"),
                Instant.parse("2026-01-01T10:00:00Z")
        );
    }

    @Test
    void listRecordingsReturnsServiceResult() {
        when(service.listRecordings(CLASS_ID, null)).thenReturn(List.of(response()));

        List<LiveClassRecordingResponse> result =
                controller.listRecordings(CLASS_ID, null);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).recordingId()).isEqualTo(RECORDING_ID);
        assertThat(result.get(0).liveClassId()).isEqualTo(CLASS_ID);
        assertThat(result.get(0).status()).isEqualTo(RecordingStatus.COMPLETED);
        verify(service).listRecordings(CLASS_ID, null);
    }

    @Test
    void getRecordingReturnsServiceResult() {
        when(service.getRecording(CLASS_ID, RECORDING_ID, null)).thenReturn(response());

        LiveClassRecordingResponse result =
                controller.getRecording(CLASS_ID, RECORDING_ID, null);

        assertThat(result.recordingId()).isEqualTo(RECORDING_ID);
        assertThat(result.status()).isEqualTo(RecordingStatus.COMPLETED);
        assertThat(result.fileName()).isEqualTo("session-1.mp4");
        assertThat(result.contentType()).isEqualTo("video/mp4");
        assertThat(result.fileSizeBytes()).isEqualTo(123456L);
        assertThat(result.durationSeconds()).isEqualTo(3600);
    }

    @Test
    void responseDtoDoesNotExposeStorageKey() throws Exception {
        String json = objectMapper.writeValueAsString(response());

        assertThat(json).contains("recordingId");
        assertThat(json).contains("fileName");
        assertThat(json).contains("status");
        assertThat(json).doesNotContain("storageKey");
    }

    @Test
    void accessDeniedPropagatesFromList() {
        org.springframework.security.access.AccessDeniedException ex =
                new org.springframework.security.access.AccessDeniedException("forbidden");
        doThrow(ex).when(service).listRecordings(CLASS_ID, null);

        assertThatThrownBy(() -> controller.listRecordings(CLASS_ID, null))
                .isInstanceOf(org.springframework.security.access.AccessDeniedException.class)
                .hasMessage("forbidden");
    }

    @Test
    void recordingNotFoundPropagates() {
        doThrow(new ResourceNotFoundException("Recording not found: " + RECORDING_ID))
                .when(service).getRecording(CLASS_ID, RECORDING_ID, null);

        assertThatThrownBy(() ->
                controller.getRecording(CLASS_ID, RECORDING_ID, null))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void conflictPropagates() {
        doThrow(new RecordingConflictException("already recording"))
                .when(service).listRecordings(CLASS_ID, null);

        assertThatThrownBy(() -> controller.listRecordings(CLASS_ID, null))
                .isInstanceOf(RecordingConflictException.class);
    }

    @Test
    void preAuthorizeAnnotationsArePresent() throws Exception {
        java.lang.reflect.Method list =
                LiveClassRecordingController.class.getMethod(
                        "listRecordings", UUID.class, com.olympiad.liveclass.security.LiveClassPrincipal.class);
        java.lang.reflect.Method get =
                LiveClassRecordingController.class.getMethod(
                        "getRecording", UUID.class, UUID.class,
                        com.olympiad.liveclass.security.LiveClassPrincipal.class);

        assertThat(list.isAnnotationPresent(org.springframework.security.access.prepost.PreAuthorize.class))
                .isTrue();
        assertThat(get.isAnnotationPresent(org.springframework.security.access.prepost.PreAuthorize.class))
                .isTrue();
    }

    @Test
    void startRecordingPropagatesNodeUnavailableAsRealError() {
        doThrow(new NodeUnavailableException("Node rejected recording start"))
                .when(service).startRecording(CLASS_ID, null);

        assertThatThrownBy(() -> controller.startRecording(CLASS_ID, null))
                .isInstanceOf(NodeUnavailableException.class)
                .isNotInstanceOf(org.springframework.security.access.AccessDeniedException.class);
    }

    @Test
    void startRecordingPropagatesRecordingPendingReconciliationAsRealError() {
        doThrow(new com.olympiad.liveclass.exception.RecordingPendingReconciliationException(
                "Node recording start outcome is ambiguous"))
                .when(service).startRecording(CLASS_ID, null);

        assertThatThrownBy(() -> controller.startRecording(CLASS_ID, null))
                .isInstanceOf(com.olympiad.liveclass.exception.RecordingPendingReconciliationException.class)
                .isNotInstanceOf(org.springframework.security.access.AccessDeniedException.class);
    }
}
