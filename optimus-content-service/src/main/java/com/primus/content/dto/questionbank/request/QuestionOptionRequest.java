
package com.primus.content.dto.questionbank.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record QuestionOptionRequest(

    @NotBlank
    String optionText,

    @NotNull
    Integer displayOrder

) {}
