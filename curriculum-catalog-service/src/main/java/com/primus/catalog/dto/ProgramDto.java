package com.primus.catalog.dto;


public record ProgramDto(Long id, String programCode, String programName, String programDescription, boolean active) {
}