package com.primus.catalog.dto;

import java.util.UUID;

public record CurriculumTopicDto(
		UUID id, 
		UUID curriculumVersionId, 
		Long topicId, 
		Integer displayOrder) {

}
