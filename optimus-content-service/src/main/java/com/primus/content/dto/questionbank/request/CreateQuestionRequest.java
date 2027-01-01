package com.primus.content.dto.questionbank.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.Valid;

import java.util.List;
import java.util.UUID;

public record CreateQuestionRequest(
    @NotBlank String questionType,
    @NotEmpty List<UUID> curriculumSubtopicIds,

    // Optional initial version content. When provided, the service creates
    // Question + initial QuestionVersion atomically in one transaction.
    String questionText,
    String difficulty,
    String explanation,
    List<@Valid QuestionOptionRequest> options,
    String answerData,
    String answerExplanation,
    List<Long> tagIds
) {}