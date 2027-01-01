package com.primus.content.dto.questionbank.response;

import java.util.List;
import java.util.UUID;

public record QuestionResponse(
    Long questionId,
    Long questionVersionId,
    String questionType,
    String status,
    List<UUID> curriculumSubtopicIds
) {}