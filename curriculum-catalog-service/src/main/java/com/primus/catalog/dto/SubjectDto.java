package com.primus.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SubjectDto(
	
	Long id,
	
	@NotBlank(message = "subject Code is required") 
    @Size(max = 255)
	String subjectCode,
	
	@NotBlank(message = "subject Name is required") 
    @Size(max = 255)
	String subjectName,
	
	@NotBlank(message = "Subject Description is required") 
    @Size(max = 255)
	String subjectDescription,
	
	Boolean active) {

	public SubjectDto {
        if (active == null) {
            active = false; // Sets default if missing from JSON
        }
    }

}
