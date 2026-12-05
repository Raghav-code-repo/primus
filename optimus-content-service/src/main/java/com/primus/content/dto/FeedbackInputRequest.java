package com.primus.content.dto;

import com.primus.content.entity.FeedbackSeverity;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record FeedbackInputRequest(
		@Positive int pageNumber, 
		@Size(max = 1000) String anchorText,
		@NotBlank @Size(max = 5000) String comment, 
		@NotNull FeedbackSeverity severity,
		@NotBlank @Size(max = 100) String createdBy) {
}
