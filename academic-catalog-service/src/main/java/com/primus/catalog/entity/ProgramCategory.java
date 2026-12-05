package com.primus.catalog.entity;

public enum ProgramCategory {

	BOARD("BRD"), COMPETITIVE("CMP"), CERTIFICATION("CRT");

	private final String code;

	ProgramCategory(String code) {
		this.code = code;
	}

	public String getCode() {
		return code;
	}
}