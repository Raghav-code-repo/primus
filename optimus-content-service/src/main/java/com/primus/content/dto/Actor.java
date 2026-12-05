package com.primus.content.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record Actor(
		@NotBlank @Size(max = 100) String actorUserId) {

}
