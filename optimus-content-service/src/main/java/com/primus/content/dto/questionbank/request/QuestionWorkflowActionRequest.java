
package com.primus.content.dto.questionbank.request;

import jakarta.validation.constraints.Size;

public record QuestionWorkflowActionRequest(
        @Size(max = 5000)
        String comments
) {
}
