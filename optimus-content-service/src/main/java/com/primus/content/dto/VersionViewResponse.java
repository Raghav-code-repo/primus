package com.primus.content.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.primus.content.entity.ContentType;
import com.primus.content.entity.VersionStatus;

public record VersionViewResponse(
		UUID id, 
		UUID contentId, 
		int versionNumber,
		String title, 
		String description, 
		VersionStatus status,
		ContentType contentType,
		String originalFileName, 
		String mimeType, 
		Long fileSizeBytes, 
		Integer pageCount,
		String externalUrl, 
		List<UUID> curriculumSubtopicIds, 
		Instant createdAt, 
		Instant submittedAt,
		Instant approvedAt, 
		Instant publishedAt) {
}
