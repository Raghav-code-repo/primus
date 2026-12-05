package com.primus.content.dto;

import java.util.Set;
import java.util.UUID;

import jakarta.validation.constraints.NotEmpty;

public record MappingInputRequest(
		@NotEmpty Set<UUID> curriculumSubtopicIds) {

}
