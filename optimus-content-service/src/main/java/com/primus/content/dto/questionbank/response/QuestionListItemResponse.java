
package com.primus.content.dto.questionbank.response;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record QuestionListItemResponse(
        Long questionId,
        String questionType,
        String status,
        Long createdBy,
        List<UUID> curriculumSubtopicIds,
        QuestionLatestVersionResponse latestVersion,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
