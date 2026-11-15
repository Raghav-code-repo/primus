package com.primus.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SubtopicDto(

	Long id,
	
	Long topicId, // Captures the topicId from the request
	
	@NotBlank(message = "subtopic Code is required") 
    @Size(max = 50)
	String subtopicCode,
	
	@NotBlank(message = "subtopic Name is required") 
    @Size(max = 255)
	String subtopicName,
	
	@NotBlank(message = "subtopic Description is required") 
    @Size(max = 255)
	String subtopicDescription,
	
	Boolean active) {

		public SubtopicDto {
	        if (active == null) {
	            active = false; // Sets default if missing from JSON
	        }
	    }

	}