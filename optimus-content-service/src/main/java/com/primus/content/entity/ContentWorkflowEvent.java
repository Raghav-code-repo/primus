package com.primus.content.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "content_workflow_event")
public class ContentWorkflowEvent {
	
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(name = "content_workflow_id")
	private UUID id;
	
	@Column(name = "content_version_id", nullable = false)
	UUID versionId;
	
	@Column(name = "from_status")
	String fromStatus;
	
	@Column(name = "to_status", nullable = false)
	String toStatus;
	
	@Column(nullable = false)
	String action;
	
	@Column(name = "actor_user_id", nullable = false)
	String actor;
	
	String note;
	
	@Column(name = "created_at", nullable = false)
	Instant createdAt;

	public ContentWorkflowEvent() {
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

	public UUID getVersionId() {
		return versionId;
	}

	public void setVersionId(UUID versionId) {
		this.versionId = versionId;
	}

	public String getFromStatus() {
		return fromStatus;
	}

	public void setFromStatus(String fromStatus) {
		this.fromStatus = fromStatus;
	}

	public String getToStatus() {
		return toStatus;
	}

	public void setToStatus(String toStatus) {
		this.toStatus = toStatus;
	}

	public String getAction() {
		return action;
	}

	public void setAction(String action) {
		this.action = action;
	}

	public String getActor() {
		return actor;
	}

	public void setActor(String actor) {
		this.actor = actor;
	}

	public String getNote() {
		return note;
	}

	public void setNote(String note) {
		this.note = note;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public void setCreatedAt(Instant createdAt) {
		this.createdAt = createdAt;
	}
	
}
