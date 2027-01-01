
package com.primus.content.entity.questionbank;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "question_review_history",
    indexes = {
        @Index(
            name = "idx_question_review_history_question",
            columnList = "question_id"
        ),
        @Index(
            name = "idx_question_review_history_created_at",
            columnList = "created_at"
        )
    }
)
public class QuestionReviewHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "review_history_id")
    private Long reviewHistoryId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(name = "previous_status", length = 30)
    private String previousStatus;

    @Column(name = "new_status", nullable = false, length = 30)
    private String newStatus;

    @Column(name = "action", nullable = false, length = 50)
    private String action;

    // Legacy numeric identity
    @Column(name = "performed_by")
    private Long performedBy;

    // New Identity Service UUID
    @Column(name = "performed_by_user_id", length = 36)
    private String performedByUserId;

    // Legacy numeric reviewer identity
    @Column(name = "assigned_reviewer_id")
    private Long assignedReviewerId;

    // New Identity Service reviewer UUID
    @Column(name = "assigned_reviewer_user_id", length = 36)
    private String assignedReviewerUserId;

    @Column(name = "comments", columnDefinition = "TEXT")
    private String comments;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public QuestionReviewHistory() {
    }

    public Long getReviewHistoryId() {
        return reviewHistoryId;
    }

    public void setReviewHistoryId(Long reviewHistoryId) {
        this.reviewHistoryId = reviewHistoryId;
    }

    public Question getQuestion() {
        return question;
    }

    public void setQuestion(Question question) {
        this.question = question;
    }

    public String getPreviousStatus() {
        return previousStatus;
    }

    public void setPreviousStatus(String previousStatus) {
        this.previousStatus = previousStatus;
    }

    public String getNewStatus() {
        return newStatus;
    }

    public void setNewStatus(String newStatus) {
        this.newStatus = newStatus;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }

    public Long getPerformedBy() {
        return performedBy;
    }

    public void setPerformedBy(Long performedBy) {
        this.performedBy = performedBy;
    }

    public String getPerformedByUserId() {
        return performedByUserId;
    }

    public void setPerformedByUserId(String performedByUserId) {
        this.performedByUserId = performedByUserId;
    }

    public Long getAssignedReviewerId() {
        return assignedReviewerId;
    }

    public void setAssignedReviewerId(Long assignedReviewerId) {
        this.assignedReviewerId = assignedReviewerId;
    }

    public String getAssignedReviewerUserId() {
        return assignedReviewerUserId;
    }

    public void setAssignedReviewerUserId(String assignedReviewerUserId) {
        this.assignedReviewerUserId = assignedReviewerUserId;
    }

    public String getComments() {
        return comments;
    }

    public void setComments(String comments) {
        this.comments = comments;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
