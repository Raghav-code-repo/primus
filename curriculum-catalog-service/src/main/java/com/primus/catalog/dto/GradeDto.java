package com.primus.catalog.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record GradeDto(
		Long id,
		
		@NotNull(message = "gradeNumber is required")
		@Min(value = 1, message = "gradeNumber must be greater than 0") 
		Integer gradeNumber,
		
		@NotBlank(message = "gradeName name is required") 
	    @Size(max = 255)
		String gradeName,
		
		Boolean active) {
	
	public GradeDto {
        if (active == null) {
            active = false; // Sets default if missing from JSON
        }
    }
}
