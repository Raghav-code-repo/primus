package com.primus.catalog.dto;

import java.util.UUID;

import com.primus.catalog.entity.CatalogStatus;
import jakarta.validation.constraints.NotNull;

public record CurriculumTopicRequest(
		@NotNull(message = "Curriculum version is required")
		UUID curriculumVersionId,
		@NotNull(message = "Curriculum topic is required")
		Long topicId,
		@NotNull(message = "Display order is required")
		Integer displayOrder,
		String description,
		CatalogStatus status) {

}
