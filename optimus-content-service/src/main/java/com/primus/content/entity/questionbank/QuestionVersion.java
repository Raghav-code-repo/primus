
package com.primus.content.entity.questionbank;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;


@Entity
@Table(
    name = "question_version",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uq_question_version",
            columnNames = {"question_id", "version_no"}
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
public class QuestionVersion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "question_version_id")
    private Long questionVersionId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(name = "version_no", nullable = false)
    private Integer versionNo;

    @Column(
        name = "question_text",
        nullable = false,
        columnDefinition = "TEXT"
    )
    private String questionText;

    @Column(length = 20)
    private String difficulty;

    @Column(columnDefinition = "TEXT")
    private String explanation;

    @Column(nullable = false, length = 30)
    private String status = "DRAFT";

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    // Version ownership and reviewer assignment

    @Column(name = "created_by_user_id", length = 36)
    private String createdByUserId;

    @Column(name = "assigned_reviewer_user_id", length = 36)
    private String assignedReviewerUserId;

    // Version lifecycle timestamps

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @Column(name = "reviewed_by_user_id", length = 36)
    private String reviewedByUserId;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "published_by_user_id", length = 36)
    private String publishedByUserId;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
