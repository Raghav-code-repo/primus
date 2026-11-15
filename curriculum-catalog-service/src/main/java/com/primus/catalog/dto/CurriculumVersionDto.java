package com.primus.catalog.dto;

import java.time.Instant;
import java.util.UUID;

import com.primus.catalog.entity.CurriculumVersionStatus;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CurriculumVersionDto(
		
		UUID id,
		
		Long programId,
		
		Long gradeId,
		
		Long subjectId,
		
	    Integer versionNo,
	    
	    @NotBlank(message = "Version Name is required") 
	    @Size(max = 50)
	    String versionName,
	    
	    java.time.LocalDate effectiveFrom,
	    
	    java.time.LocalDate effectiveTo,
	    
	    @NotNull
	    CurriculumVersionStatus status,
	    
	    Instant createdAt,
	    
	    Instant updatedAt
	){

	public CurriculumVersionDto {
        if (status == null) {
        	status = CurriculumVersionStatus.DRAFT;// Sets default if missing from JSON
        }
    }

}