package com.primus.catalog.entity;

public enum AcademicStream {
	
	STEM("STM"),
    COMMERCE("COM"),
    ARTS("ART");

    private final String code;
    AcademicStream(String code) { this.code = code; }
    public String getCode() { return code; }
}
