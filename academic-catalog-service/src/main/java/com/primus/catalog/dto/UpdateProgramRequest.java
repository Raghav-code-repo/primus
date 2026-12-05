package com.primus.catalog.dto;

import com.primus.catalog.entity.ProgramCategory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateProgramRequest(
		
	@NotNull(message = "Program category is required")
    ProgramCategory programCategory,
	    
    @NotBlank(message = "Acronym must be 3-6 alphanumeric characters") 
    String programAcronym,
    
    @NotBlank(message = "Program name is required")
    @Size(min = 3, max = 150)
    String programName,

    String programDescription) {
	
}