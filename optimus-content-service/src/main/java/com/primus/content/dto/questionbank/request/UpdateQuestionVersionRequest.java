
package com.primus.content.dto.questionbank.request;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

public record UpdateQuestionVersionRequest(

        @NotBlank
        String questionText,

        @NotBlank
        String difficulty,

        String explanation,

        @NotEmpty
        List<@Valid QuestionOptionRequest> options,

        @NotBlank
        String answerData,

        String answerExplanation,

        List<Long> tagIds

) {
}
