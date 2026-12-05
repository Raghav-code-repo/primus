package com.primus.content.dto;

import com.primus.content.entity.Decision;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record DecisionInputRequest (
		@NotNull Decision decision, 
		@NotBlank String actorUserId, 
		@Size(max = 1000) String note) {

}
