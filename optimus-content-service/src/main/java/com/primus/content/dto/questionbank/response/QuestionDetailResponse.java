
package com.primus.content.dto.questionbank.response;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public class QuestionDetailResponse {

    private Long questionId;

    private String questionType;

    private Long createdBy;

    private String status;

    private List<UUID> curriculumSubtopicIds;

    private List<QuestionSourceResponse> sources;

    private List<QuestionVersionResponse> versions;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    public QuestionDetailResponse() {
    }

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
    }

    public String getQuestionType() {
        return questionType;
    }

    public void setQuestionType(String questionType) {
        this.questionType = questionType;
    }

    public Long getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(Long createdBy) {
        this.createdBy = createdBy;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public List<UUID> getCurriculumSubtopicIds() {
        return curriculumSubtopicIds;
    }

    public void setCurriculumSubtopicIds(List<UUID> curriculumSubtopicIds) {
        this.curriculumSubtopicIds = curriculumSubtopicIds;
    }

    public List<QuestionSourceResponse> getSources() {
        return sources;
    }

    public void setSources(List<QuestionSourceResponse> sources) {
        this.sources = sources;
    }

    public List<QuestionVersionResponse> getVersions() {
        return versions;
    }

    public void setVersions(List<QuestionVersionResponse> versions) {
        this.versions = versions;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
