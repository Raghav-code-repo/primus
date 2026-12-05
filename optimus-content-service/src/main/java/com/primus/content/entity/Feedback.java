package com.primus.content.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "content_review_feedback")
public class Feedback {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(name = "content_review_id")
	private UUID id;
	
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "content_version_id", nullable = false)
	ContentVersion version;
	
	@Column(name = "page_number", nullable = false)
	int pageNumber;
	
	@Column(name = "anchor_text")
	String anchorText;
	
	@Column(nullable = false, columnDefinition = "text")
	String comment;
	
	@Enumerated(EnumType.STRING)
	FeedbackSeverity severity;
	
	@Enumerated(EnumType.STRING)
	FeedbackStatus status;
	
	@Column(name = "created_by", nullable = false)
	String createdBy;
	
	@Column(name = "created_at", nullable = false)
	Instant createdAt;
	
	@Column(name = "resolved_by")
	String resolvedBy;
	
	@Column(name = "resolved_at")
	Instant resolvedAt;
	
	@Column(name = "resolution_note")
	String resolutionNote;

	public Feedback() {
		super();
	}
	
	@PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
    }


	public UUID getId() {
		return id;
	}

	public void setId(UUID id) {
		this.id = id;
	}

	public ContentVersion getVersion() {
		return version;
	}

	public void setVersion(ContentVersion version) {
		this.version = version;
	}

	public int getPageNumber() {
		return pageNumber;
	}

	public void setPageNumber(int pageNumber) {
		this.pageNumber = pageNumber;
	}

	public String getAnchorText() {
		return anchorText;
	}

	public void setAnchorText(String anchorText) {
		this.anchorText = anchorText;
	}

	public String getComment() {
		return comment;
	}

	public void setComment(String comment) {
		this.comment = comment;
	}

	public FeedbackSeverity getSeverity() {
		return severity;
	}

	public void setSeverity(FeedbackSeverity severity) {
		this.severity = severity;
	}

	public FeedbackStatus getStatus() {
		return status;
	}

	public void setStatus(FeedbackStatus status) {
		this.status = status;
	}

	public String getCreatedBy() {
		return createdBy;
	}

	public void setCreatedBy(String createdBy) {
		this.createdBy = createdBy;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public void setCreatedAt(Instant createdAt) {
		this.createdAt = createdAt;
	}

	public String getResolvedBy() {
		return resolvedBy;
	}

	public void setResolvedBy(String resolvedBy) {
		this.resolvedBy = resolvedBy;
	}

	public Instant getResolvedAt() {
		return resolvedAt;
	}

	public void setResolvedAt(Instant resolvedAt) {
		this.resolvedAt = resolvedAt;
	}

	public String getResolutionNote() {
		return resolutionNote;
	}

	public void setResolutionNote(String resolutionNote) {
		this.resolutionNote = resolutionNote;
	}

}
