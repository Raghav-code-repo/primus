package com.primus.content.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NewVersionRequest(

		@Size(max = 1000) String changeSummary,

		@NotBlank @Size(max = 100) String createdBy) {

}
