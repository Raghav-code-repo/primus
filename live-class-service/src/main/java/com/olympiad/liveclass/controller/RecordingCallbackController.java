package com.olympiad.liveclass.controller;

import com.olympiad.liveclass.dto.LiveClassRecordingResponse;
import com.olympiad.liveclass.entity.LiveClassRecording;
import com.olympiad.liveclass.exception.InvalidRequestException;
import com.olympiad.liveclass.exception.ResourceNotFoundException;
import com.olympiad.liveclass.service.LiveClassRecordingService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/internal/recordings")
public class RecordingCallbackController {

    private final LiveClassRecordingService service;
    private final String internalToken;

    public RecordingCallbackController(
            LiveClassRecordingService service,
            @Value("${node-classroom.internal-token:}") String internalToken) {
        this.service = service;
        this.internalToken = internalToken;
    }

    /**
     * Node callback for Egress lifecycle updates.
     * Authenticated via x-internal-token (separate from public JWT authentication).
     * Callback updates cannot modify recordings belonging to another class because
     * the service looks up the recording by ID and validates the Egress ID match.
     */
    @PostMapping("/callback")
    public ResponseEntity<Map<String, Object>> callback(
            @RequestHeader(value = "x-internal-token", required = false) String internalToken,
            @RequestBody RecordingCallbackRequest request) {

        validateInternalToken(internalToken);

        UUID recordingId = parseUuid(request.recordingId(), "recordingId");
        UUID classId = parseUuid(request.classId(), "classId");

        LiveClassRecording recording = service.processNodeCallback(
                classId,
                recordingId,
                request.egressId(),
                request.status(),
                request.failureReason(),
                request.fileName(),
                request.contentType(),
                request.fileSizeBytes(),
                request.durationSeconds()
        );

        return ResponseEntity.ok(Map.of(
                "acknowledged", true,
                "recordingId", recording.getId(),
                "status", recording.getStatus()
        ));
    }

    private void validateInternalToken(String token) {
        if (!StringUtils.hasText(token)) {
            throw new InvalidRequestException("Missing x-internal-token header");
        }
        if (!MessageDigest.isEqual(
                token.getBytes(StandardCharsets.UTF_8),
                internalToken.getBytes(StandardCharsets.UTF_8))) {
            throw new InvalidRequestException("Invalid x-internal-token");
        }
    }

    private UUID parseUuid(String value, String fieldName) {
        if (!StringUtils.hasText(value)) {
            throw new InvalidRequestException(fieldName + " is required");
        }
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException ex) {
            throw new InvalidRequestException("Invalid " + fieldName + ": " + value);
        }
    }

    public record RecordingCallbackRequest(
            String classId,
            String recordingId,
            String egressId,
            String status,
            String failureReason,
            String fileName,
            String contentType,
            Long fileSizeBytes,
            Integer durationSeconds
    ) {}
}
