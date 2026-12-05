package com.primus.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateTopicRequest(
	
	@NotNull(message = "Subject is required")
	Long subjectId, // Captures the subjectCode from the request
	
	@NotBlank(message = "topic Name is required") 
    @Size(max = 100)
	String topicName,
	
	@NotBlank(message = "topic Description is required") 
    @Size(max = 255)
	String topicDescription) {

	public CreateTopicRequest {
    }

}

