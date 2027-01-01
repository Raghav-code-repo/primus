
package com.primus.content.dto.questionbank.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class QuestionSourceRequest {

    @NotNull(message = "Question ID is required")
    private Long questionId;

    private String sourceDetails;

    @Size(max = 100, message = "Usage rights cannot exceed 100 characters")
    private String usageRights;

    public QuestionSourceRequest() {
    }

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
    }

    public String getSourceDetails() {
        return sourceDetails;
    }

    public void setSourceDetails(String sourceDetails) {
        this.sourceDetails = sourceDetails;
    }

    public String getUsageRights() {
        return usageRights;
    }

    public void setUsageRights(String usageRights) {
        this.usageRights = usageRights;
    }
}
