package com.primus.catalog.dto;

import com.primus.catalog.entity.AcademicStream;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateSubjectRequest(
	
	@NotBlank(message = "subject Name is required") 
    @Size(max = 255)
	String subjectName,
	
	@NotBlank(message = "Acronym must be 3-4 alphanumeric characters") 
	String subjectAcronym,
	
	@NotNull(message = "Subject stream is required")
	AcademicStream subjectStream,
	
	@NotBlank(message = "Subject Description is required") 
    @Size(max = 255)
	String subjectDescription) {

	public CreateSubjectRequest {
    }

}
