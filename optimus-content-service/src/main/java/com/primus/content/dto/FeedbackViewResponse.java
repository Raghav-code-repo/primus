package com.primus.content.dto;

import java.time.Instant;
import java.util.UUID;

import com.primus.content.entity.FeedbackSeverity;
import com.primus.content.entity.FeedbackStatus;

public record FeedbackViewResponse(
		UUID id, 
		int pageNumber, 
		String anchorText, 
		String comment, 
		FeedbackSeverity severity,
		FeedbackStatus status, 
		String createdBy, 
		Instant createdAt, 
		String resolvedBy, 
		Instant resolvedAt,
		String resolutionNote) {
}