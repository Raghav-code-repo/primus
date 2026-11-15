package com.primus.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TopicDto(
	
	Long id,
	
	Long subjectId, // Captures the subjectId from the request
	
	@NotBlank(message = "topic Code is required") 
    @Size(max = 255)
	String topicCode,
	
	@NotBlank(message = "topic Name is required") 
    @Size(max = 255)
	String topicName,
	
	@NotBlank(message = "topic Description is required") 
    @Size(max = 255)
	String topicDescription,
	
	Boolean active) {

	public TopicDto {
        if (active == null) {
            active = false; // Sets default if missing from JSON
        }
    }

}

