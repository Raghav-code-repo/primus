package com.primus.content.dto.questionbank.response;

import java.time.LocalDateTime;
import java.util.UUID;

public record QuestionMyReviewResponse(
        Long questionId,
        Long questionVersionId,
        Integer versionNo,
        String questionText,
        String questionType,
        String difficulty,
        String workflowStatus,
        String assignmentType,
        UUID assignedReviewerUserId,
        UUID createdByUserId,
        LocalDateTime createdAt,
        LocalDateTime submittedAt,
        LocalDateTime assignedAt
) {}
