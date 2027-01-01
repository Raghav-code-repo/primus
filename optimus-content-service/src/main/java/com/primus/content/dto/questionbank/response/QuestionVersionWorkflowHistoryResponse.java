package com.primus.content.dto.questionbank.response;

import java.time.LocalDateTime;

public record QuestionVersionWorkflowHistoryResponse(
        Long versionReviewHistoryId,
        Long questionVersionId,
        String previousStatus,
        String newStatus,
        String action,
        String performedByUserId,
        String assignedReviewerUserId,
        String comments,
        LocalDateTime createdAt
) {
}