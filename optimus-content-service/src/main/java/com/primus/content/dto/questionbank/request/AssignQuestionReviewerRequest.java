
package com.primus.content.dto.questionbank.request;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record AssignQuestionReviewerRequest(
        @NotNull UUID reviewerUserId
) {
}
