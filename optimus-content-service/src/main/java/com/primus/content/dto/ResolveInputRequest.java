package com.primus.content.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResolveInputRequest(
		@NotBlank String resolvedBy, 
		@NotBlank @Size(max = 1000) String resolutionNote) {

}
