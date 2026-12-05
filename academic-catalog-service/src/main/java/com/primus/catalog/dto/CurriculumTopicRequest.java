package com.primus.catalog.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public record CurriculumTopicRequest(
		@NotNull(message = "Curriculum version is required")
		UUID curriculumVersionId,
		@NotNull(message = "Curriculum topic is required")
		Long topicId,
		@NotNull(message = "Display order is required")
		Integer displayOrder) {

}
