package com.primus.course.exception;

import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClientException;

import tools.jackson.databind.exc.InvalidFormatException;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

import static com.primus.course.exception.ApiExceptions.*;

@RestControllerAdvice
public class GlobalExceptionHandler {
	public record ErrorBody(Instant timestamp, int status, String error, String message, Map<String, String> fields) {
	}

	@ExceptionHandler(NotFound.class)
	ResponseEntity<ErrorBody> notFound(NotFound e) {
		e.printStackTrace();
		return response(HttpStatus.NOT_FOUND, e.getMessage(),  Map.of());
	}

	@ExceptionHandler({ Conflict.class, org.springframework.dao.DataIntegrityViolationException.class,
			org.springframework.orm.ObjectOptimisticLockingFailureException.class })
	ResponseEntity<ErrorBody> conflict(Exception e) {
		e.printStackTrace();
		return response(HttpStatus.CONFLICT, e.getMessage(),  Map.of());
	}

	@ExceptionHandler(Invalid.class)
	ResponseEntity<ErrorBody> invalid(Invalid e) {
		e.printStackTrace();
		return response(HttpStatus.BAD_REQUEST, e.getMessage(),  Map.of());
	}
	
	// 1. Handles invalid Enum values & malformed JSON during deserialization (returns 400)
    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ErrorBody> handleHttpMessageNotReadable(HttpMessageNotReadableException ex) {
    	ex.printStackTrace();
    	Map<String, String> body = new LinkedHashMap<>();
    	String message = "Malformed JSON request payload:\n";
    	
    	
		if (ex.getCause() instanceof InvalidFormatException ife && ife.getTargetType() != null) {
			String fieldName = ife.getPath().isEmpty() ? "unknown"
					: ife.getPath().get(ife.getPath().size() - 1).getPropertyName();

			Class<?> targetType = ife.getTargetType();
			// 1. Handle Enum mismatch
			if (targetType.isEnum()) {
				String allowedValues = Arrays.stream(ife.getTargetType().getEnumConstants()).map(Object::toString)
						.collect(Collectors.joining(", "));

				message = String.format("Invalid value '%s' for field '%s'. Accepted values are: [%s]", ife.getValue(),
						fieldName, allowedValues);
				body.put(fieldName, message);
				// 2. Handle Integer / Numeric mismatch (e.g., String passed instead of Integer)
			} else if (targetType == Integer.class || targetType == int.class
					|| Number.class.isAssignableFrom(targetType)) {
				String fieldMsg = String.format("Invalid value '%s' for field '%s'. Expected a valid %s.",
						ife.getValue(), fieldName, targetType.getSimpleName());
				body.put(fieldName, fieldMsg);
				message = "Validation failed";
			}
		}
        return response(HttpStatus.BAD_REQUEST, "Validation failed", body);
    }

	@ExceptionHandler(MethodArgumentNotValidException.class)
	ResponseEntity<ErrorBody> validation(MethodArgumentNotValidException e) {
		e.printStackTrace();
		Map<String, String> m = new LinkedHashMap<>();
		e.getBindingResult().getFieldErrors().forEach(x -> m.put(x.getField(), x.getDefaultMessage()));
		return response(HttpStatus.BAD_REQUEST, "Validation failed", m);
	}

	@ExceptionHandler(RestClientException.class)
	ResponseEntity<ErrorBody> upstream(RestClientException e) {
		e.printStackTrace();
		return response(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage(),  Map.of());
	}

	@ExceptionHandler(Exception.class)
	ResponseEntity<ErrorBody> generic(Exception e) {
		e.printStackTrace();
		return response(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected server error",  Map.of());
	}

	private ResponseEntity<ErrorBody> response(HttpStatus s, String m, Map<String, String> fields) {
		return ResponseEntity.status(s).body(new ErrorBody(Instant.now(), s.value(), s.getReasonPhrase(), m, fields));
	}
}
