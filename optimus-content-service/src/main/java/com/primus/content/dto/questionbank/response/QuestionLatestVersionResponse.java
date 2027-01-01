
package com.primus.content.dto.questionbank.response;

import java.util.UUID;

public record QuestionLatestVersionResponse(
        Long questionVersionId,
        Integer versionNo,
        String questionText,
        String difficulty,
        String status,
        UUID assignedReviewerUserId
) {
}
