
package com.primus.content.dto.questionbank.response;

/*public class QuestionAnswerResponse {

    private Long questionAnswerId;
    private String answerData;
    private String explanation;

    public QuestionAnswerResponse() {}

    public Long getQuestionAnswerId() { return questionAnswerId; }
    public void setQuestionAnswerId(Long questionAnswerId) { this.questionAnswerId = questionAnswerId; }

    public String getAnswerData() { return answerData; }
    public void setAnswerData(String answerData) { this.answerData = answerData; }

    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }
}*/


public record QuestionAnswerResponse(
        Long questionAnswerId,
        String answerData,
        String explanation
) {
}
