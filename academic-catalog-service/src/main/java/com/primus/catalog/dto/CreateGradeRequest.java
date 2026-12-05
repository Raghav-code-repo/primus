package com.primus.catalog.dto;

import com.primus.catalog.entity.GradeStage;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateGradeRequest(

		@NotNull(message = "gradeNumber is required")
		@Min(value = 1, message = "gradeNumber must be greater than 0") 
		Integer gradeNumber,
		
		@NotBlank(message = "gradeName name is required") 
	    @Size(max = 50)
		String gradeName,
		
		@NotNull(message = "gradeStage is required") 
		GradeStage gradeStage) {
	
	public CreateGradeRequest {
    }
}
