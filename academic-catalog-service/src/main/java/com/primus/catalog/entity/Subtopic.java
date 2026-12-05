package com.primus.catalog.entity;


import java.time.Instant;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name="subtopic")
public class Subtopic {
	
	@Id
	@GeneratedValue(strategy=GenerationType.IDENTITY)
	@Column(name = "subtopic_id")
	private Long id;
	
	@Column(name = "topic_id", nullable = false)
    private Long topicId;
	
	@Column(name = "subtopic_code", nullable = false, unique = true)
	private String subtopicCode;
	
	@Column(name="subtopic_name", nullable = false)
	private String subtopicName;
	
	@Column(name = "subtopic_description", nullable = false)
	private String subtopicDescription;
	
	@Enumerated(EnumType.STRING)
    @Column(name="status", nullable = false, length = 20)
    private CatalogStatus status = CatalogStatus.DRAFT;
	
	@Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private Instant createdAt;
	
	@Column(name = "updated_at")
	@UpdateTimestamp
    private Instant updatedAt;

	public Subtopic() {
		super();
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public Long getTopicId() {
		return topicId;
	}

	public void setTopicId(Long topicId) {
		this.topicId = topicId;
	}

	public String getSubtopicCode() {
		return subtopicCode;
	}

	public void setSubtopicCode(String subtopicCode) {
		this.subtopicCode = subtopicCode;
	}

	public String getSubtopicName() {
		return subtopicName;
	}

	public void setSubtopicName(String subtopicName) {
		this.subtopicName = subtopicName;
	}

	public String getSubtopicDescription() {
		return subtopicDescription;
	}

	public void setSubtopicDescription(String subtopicDescription) {
		this.subtopicDescription = subtopicDescription;
	}

	public CatalogStatus getStatus() {
		return status;
	}

	public void setStatus(CatalogStatus status) {
		this.status = status;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public void setCreatedAt(Instant createdAt) {
		this.createdAt = createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

	public void setUpdatedAt(Instant updatedAt) {
		this.updatedAt = updatedAt;
	}
	
	

}
