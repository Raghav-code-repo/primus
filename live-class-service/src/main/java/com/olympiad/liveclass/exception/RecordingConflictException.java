package com.olympiad.liveclass.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.CONFLICT)
public class RecordingConflictException extends RuntimeException {
    public RecordingConflictException(String message) {
        super(message);
    }
}
