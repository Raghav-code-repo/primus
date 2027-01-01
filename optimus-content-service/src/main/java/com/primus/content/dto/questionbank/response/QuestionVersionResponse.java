
package com.primus.content.dto.questionbank.response;

import java.time.LocalDateTime;
import java.util.List;


public record QuestionVersionResponse(

        Long questionVersionId,

        Long questionId,

        Integer versionNo,

        String questionText,

        String difficulty,

        String explanation,

        String status,

        List<QuestionOptionResponse> options,

        List<QuestionAnswerResponse> answers,

        List<Long> tagIds,

        LocalDateTime createdAt

) {}

/*
 * public class QuestionVersionResponse {
 * 
 * private Long questionVersionId;
 * 
 * private Long questionId;
 * 
 * private Integer versionNo;
 * 
 * private String questionText;
 * 
 * private String difficulty;
 * 
 * private String explanation;
 * 
 * private String status;
 * 
 * private List<QuestionOptionResponse> options;
 * 
 * private List<QuestionAnswerResponse> answers;
 * 
 * private List<Long> tagIds;
 * 
 * private LocalDateTime createdAt;
 * 
 * public QuestionVersionResponse() { }
 * 
 * public Long getQuestionVersionId() { return questionVersionId; }
 * 
 * public void setQuestionVersionId(Long questionVersionId) {
 * this.questionVersionId = questionVersionId; }
 * 
 * public Long getQuestionId() { return questionId; }
 * 
 * public void setQuestionId(Long questionId) { this.questionId = questionId; }
 * 
 * public Integer getVersionNo() { return versionNo; }
 * 
 * public void setVersionNo(Integer versionNo) { this.versionNo = versionNo; }
 * 
 * public String getQuestionText() { return questionText; }
 * 
 * public void setQuestionText(String questionText) { this.questionText =
 * questionText; }
 * 
 * public String getDifficulty() { return difficulty; }
 * 
 * public void setDifficulty(String difficulty) { this.difficulty = difficulty;
 * }
 * 
 * public String getExplanation() { return explanation; }
 * 
 * public void setExplanation(String explanation) { this.explanation =
 * explanation; }
 * 
 * public String getStatus() { return status; }
 * 
 * public void setStatus(String status) { this.status = status; }
 * 
 * public List<QuestionOptionResponse> getOptions() { return options; }
 * 
 * public void setOptions(List<QuestionOptionResponse> options) { this.options =
 * options; }
 * 
 * public List<QuestionAnswerResponse> getAnswers() { return answers; }
 * 
 * public void setAnswers(List<QuestionAnswerResponse> answers) { this.answers =
 * answers; }
 * 
 * public List<Long> getTagIds() { return tagIds; }
 * 
 * public void setTagIds(List<Long> tagIds) { this.tagIds = tagIds; }
 * 
 * public LocalDateTime getCreatedAt() { return createdAt; }
 * 
 * public void setCreatedAt(LocalDateTime createdAt) { this.createdAt =
 * createdAt; } }
 */