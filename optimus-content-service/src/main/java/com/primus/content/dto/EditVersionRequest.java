package com.primus.content.dto;

import com.primus.content.entity.ContentType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record EditVersionRequest(
		
		@NotBlank @Size(max = 250) String title, 
		String description,
		@NotNull ContentType contentType, 
		@Size(max = 2000) String externalUrl,
		@Size(max = 1000) String changeSummary) {
}
