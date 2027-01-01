
package com.primus.content.dto.questionbank.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateQuestionSourceRequest(

    @NotBlank
    @Size(max = 5000)
    String sourceDetails,

    @Size(max = 100)
    String usageRights

) {}
