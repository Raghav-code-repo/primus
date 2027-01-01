package com.primus.content.exception;

import org.springframework.http.HttpStatus;

public class ContentException extends RuntimeException {
	final HttpStatus status;

	public ContentException(HttpStatus s, String m) {
		super(m);
		status = s;
	}

	public static ContentException missing(String m) {
		return new ContentException(HttpStatus.NOT_FOUND, m);
	}

	public static ContentException bad(String m) {
		return new ContentException(HttpStatus.BAD_REQUEST, m);
	}

	public static ContentException conflict(String m) {
		return new ContentException(HttpStatus.CONFLICT, m);
	}
	
	public static ContentException forbidden(String message) {
	    return new ContentException(HttpStatus.FORBIDDEN, message);
	}
}
