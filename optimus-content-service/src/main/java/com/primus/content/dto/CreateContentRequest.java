package com.primus.content.dto;

import com.primus.content.entity.ContentType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateContentRequest(
		
		@NotBlank 
		@Size(max = 32) 
		String contentCode, 
		
		@NotBlank(message = "Title is required") 
		@Size(max = 100) 
		String contentTitle,
		
		String contentDescription, 
		
		@NotNull(message = "Content Type is required")
		ContentType contentType, 
		
		@NotNull(message = "Owner User Id is required")
		@Size(max = 100) 
		String ownerUserId,
		
		Boolean active){
	
		public CreateContentRequest {
	        if (active == null) {
	            active = false; // Sets default if missing from JSON
	        }
	    }
}
