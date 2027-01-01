
package com.primus.content.dto.questionbank.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.Valid;
import java.util.List;

public record CreateQuestionVersionRequest(

    @NotBlank
    String questionText,

    @NotBlank
    String difficulty,

    String explanation,

    @NotEmpty
    List<@Valid QuestionOptionRequest> options,

    @NotNull
    String answerData,

    String answerExplanation,

    List<Long> tagIds

) {}
