package com.primus.catalog.dto;

import com.primus.catalog.entity.CurriculumVersionStatus;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateCurriculumVersionRequest(
		
		@NotNull(message = "Program is required")
		Long programId,
		
		@NotNull(message = "Grade is required")
		Long gradeId,
		
		@NotNull(message = "Subject is required")
		Long subjectId,
		
		@NotBlank(message = "Version No is required")
	    String versionNo,
	    
	    @NotBlank(message = "Version Name is required") 
	    @Size(max = 50)
	    String versionName,
	    
	    @NotNull(message = "Effective from is required") 
	    java.time.LocalDate effectiveFrom,
	    
	    java.time.LocalDate effectiveTo,
	    
	    @NotNull
	    CurriculumVersionStatus status
	){

	public CreateCurriculumVersionRequest {
        if (status == null) {
        	status = CurriculumVersionStatus.DRAFT;// Sets default if missing from JSON
        }
    }

}