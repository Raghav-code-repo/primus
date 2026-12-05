package com.primus.catalog.exception;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;


@RestControllerAdvice
class AcademicExceptionHandler {
	record ErrorBody(Instant timestamp, int status, String message, Map<String, String> fields) {
	}

	@ExceptionHandler(AcademicException.class)
	ResponseEntity<ErrorBody> domain(AcademicException e) {
		e.printStackTrace();
		return ResponseEntity.status(e.status)
				.body(new ErrorBody(Instant.now(), e.status.value(), e.getMessage(), Map.of()));
	}

	@ExceptionHandler(MethodArgumentNotValidException.class)
	ResponseEntity<ErrorBody> validation(MethodArgumentNotValidException e) {
		e.printStackTrace();
		Map<String, String> m = new LinkedHashMap<>();
		e.getBindingResult().getFieldErrors().forEach(x -> m.put(x.getField(), x.getDefaultMessage()));
		return ResponseEntity.badRequest().body(new ErrorBody(Instant.now(), 400, "Validation failed", m));
	}

	@ExceptionHandler(Exception.class)
	ResponseEntity<ErrorBody> other(Exception e) {
		e.printStackTrace();
		return ResponseEntity.internalServerError()
				.body(new ErrorBody(Instant.now(), 500, "Unexpected server error", Map.of()));
	}
}
