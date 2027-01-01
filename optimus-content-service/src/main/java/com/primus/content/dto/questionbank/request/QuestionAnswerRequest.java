
package com.primus.content.dto.questionbank.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class QuestionAnswerRequest {

    @NotNull(message = "Question version ID is required")
    private Long questionVersionId;

    @NotBlank(message = "Answer data is required")
    private String answerData;

    @Size(max = 5000, message = "Explanation cannot exceed 5000 characters")
    private String explanation;

    public QuestionAnswerRequest() {
    }

    public Long getQuestionVersionId() {
        return questionVersionId;
    }

    public void setQuestionVersionId(Long questionVersionId) {
        this.questionVersionId = questionVersionId;
    }

    public String getAnswerData() {
        return answerData;
    }

    public void setAnswerData(String answerData) {
        this.answerData = answerData;
    }

    public String getExplanation() {
        return explanation;
    }

    public void setExplanation(String explanation) {
        this.explanation = explanation;
    }
}
