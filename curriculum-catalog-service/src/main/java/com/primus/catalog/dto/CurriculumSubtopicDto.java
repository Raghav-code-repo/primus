package com.primus.catalog.dto;

import java.util.UUID;

public record CurriculumSubtopicDto(
		UUID id,
		UUID curriculumTopicId, 
		Long subtopicId, 
		Integer displayOrder) {

}
