package com.olympiad.liveclass.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Thrown when a Node recording operation cannot be confirmed due to a
 * transport-level failure (timeout, connection reset, etc.) and the recording
 * remains in an intermediate lifecycle state (STARTING or STOPPING).
 * The outcome is ambiguous and must be reconciled later.
 */
@ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
public class RecordingPendingReconciliationException extends RuntimeException {

    public RecordingPendingReconciliationException(String message) {
        super(message);
    }
}
