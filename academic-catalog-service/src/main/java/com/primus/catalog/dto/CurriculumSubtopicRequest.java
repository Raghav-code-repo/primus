package com.primus.catalog.dto;

import java.util.UUID;

import com.primus.catalog.entity.CatalogStatus;
import jakarta.validation.constraints.NotNull;

public record CurriculumSubtopicRequest(
		@NotNull(message = "Curriculum topic is required")
		UUID curriculumTopicId,
		@NotNull(message = "Curriculum subtopic is required")
		Long subtopicId,
		@NotNull(message = "Display order is required")
		Integer displayOrder,
		String description,
		CatalogStatus status) {

}
