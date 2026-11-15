package com.olympiad.liveclass.dto;

import com.olympiad.liveclass.enums.RecordingStatus;

import java.time.Instant;
import java.util.UUID;

public record LiveClassRecordingResponse(
        UUID recordingId,
        UUID liveClassId,
        RecordingStatus status,
        String fileName,
        String contentType,
        Long fileSizeBytes,
        Integer durationSeconds,
        Instant startedAt,
        Instant endedAt,
        Instant createdAt
) {
    public static LiveClassRecordingResponse from(com.olympiad.liveclass.entity.LiveClassRecording recording) {
        return new LiveClassRecordingResponse(
                recording.getId(),
                recording.getLiveClassId(),
                recording.getStatus(),
                recording.getFileName(),
                recording.getContentType(),
                recording.getFileSizeBytes(),
                recording.getDurationSeconds(),
                recording.getStartedAt(),
                recording.getEndedAt(),
                recording.getCreatedAt()
        );
    }
}
