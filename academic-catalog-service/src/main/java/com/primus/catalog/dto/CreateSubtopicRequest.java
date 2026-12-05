package com.primus.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateSubtopicRequest(

	@NotNull(message = "topic is required")	
	Long topicId, // Captures the topicId from the request
	
	@NotBlank(message = "subtopic Name is required") 
    @Size(max = 255)
	String subtopicName,
	
	@NotBlank(message = "subtopic Description is required") 
    @Size(max = 255)
	String subtopicDescription) {

	public CreateSubtopicRequest {
    }

}