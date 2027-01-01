
package com.primus.content.dto.questionbank.response;

public class QuestionSourceResponse {

    private Long questionSourceId;
    private String sourceDetails;
    private String usageRights;

    public QuestionSourceResponse() {}

    public Long getQuestionSourceId() { return questionSourceId; }
    public void setQuestionSourceId(Long questionSourceId) { this.questionSourceId = questionSourceId; }

    public String getSourceDetails() { return sourceDetails; }
    public void setSourceDetails(String sourceDetails) { this.sourceDetails = sourceDetails; }

    public String getUsageRights() { return usageRights; }
    public void setUsageRights(String usageRights) { this.usageRights = usageRights; }
}
