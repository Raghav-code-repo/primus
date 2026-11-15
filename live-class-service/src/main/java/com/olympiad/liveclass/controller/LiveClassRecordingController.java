package com.olympiad.liveclass.controller;

import com.olympiad.liveclass.dto.LiveClassRecordingResponse;
import com.olympiad.liveclass.entity.LiveClassRecording;
import com.olympiad.liveclass.enums.RecordingStatus;
import com.olympiad.liveclass.security.LiveClassPrincipal;
import com.olympiad.liveclass.service.LiveClassRecordingService;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/live-classes")
public class LiveClassRecordingController {

    private final LiveClassRecordingService service;

    public LiveClassRecordingController(LiveClassRecordingService service) {
        this.service = service;
    }

    @PreAuthorize("hasAnyAuthority('LIVE_CLASS_RECORD_READ', 'LIVE_CLASS_REPLAY')")
    @GetMapping("/{classId}/recordings")
    @ResponseStatus(HttpStatus.OK)
    public List<LiveClassRecordingResponse> listRecordings(
            @PathVariable UUID classId,
            @AuthenticationPrincipal LiveClassPrincipal principal) {

        return service.listRecordings(classId, principal);
    }

    @PreAuthorize("hasAnyAuthority('LIVE_CLASS_RECORD_READ', 'LIVE_CLASS_REPLAY')")
    @GetMapping("/{classId}/recordings/{recordingId}")
    @ResponseStatus(HttpStatus.OK)
    public LiveClassRecordingResponse getRecording(
            @PathVariable UUID classId,
            @PathVariable UUID recordingId,
            @AuthenticationPrincipal LiveClassPrincipal principal) {

        return service.getRecording(classId, recordingId, principal);
    }

    @PreAuthorize("hasAuthority('LIVE_CLASS_RECORD_START')")
    @PostMapping("/{classId}/recordings/start")
    @ResponseStatus(HttpStatus.OK)
    public LiveClassRecordingResponse startRecording(
            @PathVariable UUID classId,
            @AuthenticationPrincipal LiveClassPrincipal principal) {

        LiveClassRecording recording = service.startRecording(classId, principal);
        return LiveClassRecordingResponse.from(recording);
    }

    @PreAuthorize("hasAuthority('LIVE_CLASS_RECORD_STOP')")
    @PostMapping("/{classId}/recordings/{recordingId}/stop")
    @ResponseStatus(HttpStatus.OK)
    public LiveClassRecordingResponse stopRecording(
            @PathVariable UUID classId,
            @PathVariable UUID recordingId,
            @AuthenticationPrincipal LiveClassPrincipal principal) {

        LiveClassRecording recording = service.stopRecording(classId, recordingId, principal);
        return LiveClassRecordingResponse.from(recording);
    }

    @PreAuthorize("hasAnyAuthority('LIVE_CLASS_RECORD_START', 'LIVE_CLASS_RECORD_STOP')")
    @PostMapping("/{classId}/recordings/{recordingId}/reconcile")
    @ResponseStatus(HttpStatus.OK)
    public LiveClassRecordingResponse reconcileRecording(
            @PathVariable UUID classId,
            @PathVariable UUID recordingId,
            @AuthenticationPrincipal LiveClassPrincipal principal) {

        LiveClassRecording recording = service.reconcileRecording(classId, recordingId, principal);
        return LiveClassRecordingResponse.from(recording);
    }

    @PreAuthorize("hasAnyAuthority('LIVE_CLASS_RECORD_READ', 'LIVE_CLASS_REPLAY')")
    @GetMapping("/{classId}/recordings/{recordingId}/status")
    @ResponseStatus(HttpStatus.OK)
    public RecordingStatusResponse getRecordingStatus(
            @PathVariable UUID classId,
            @PathVariable UUID recordingId,
            @AuthenticationPrincipal LiveClassPrincipal principal) {

        // Reuse the existing authorization logic via getRecording, then return status only.
        LiveClassRecordingResponse response = service.getRecording(classId, recordingId, principal);
        return new RecordingStatusResponse(
                response.recordingId(),
                response.liveClassId(),
                response.status()
        );
    }

    public record RecordingStatusResponse(
            UUID recordingId,
            UUID liveClassId,
            RecordingStatus status
    ) {}
}
