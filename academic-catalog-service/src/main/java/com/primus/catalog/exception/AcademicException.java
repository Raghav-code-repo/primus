package com.primus.catalog.exception;

import org.springframework.http.HttpStatus;



public class AcademicException extends RuntimeException {
	final HttpStatus status;

	public AcademicException(HttpStatus s, String m) {
		super(m);
		status = s;
	}

	public static AcademicException missing(String m) {
		return new AcademicException(HttpStatus.NOT_FOUND, m);
	}

	public static AcademicException bad(String m) {
		return new AcademicException(HttpStatus.BAD_REQUEST, m);
	}

	public static AcademicException conflict(String m) {
		return new AcademicException(HttpStatus.CONFLICT, m);
	}
}
