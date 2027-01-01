
package com.primus.content.dto.questionbank.response;

import java.time.LocalDateTime;

public record QuestionWorkflowHistoryResponse(
        Long reviewHistoryId,
        Long questionId,
        String previousStatus,
        String newStatus,
        String action,
        String performedByUserId,
        String assignedReviewerUserId,
        String comments,
        LocalDateTime createdAt
) {
}
