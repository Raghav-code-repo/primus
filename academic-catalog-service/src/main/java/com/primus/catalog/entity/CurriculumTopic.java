package com.primus.catalog.entity;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.*;

@Entity
@Table(name = "curriculum_topic")
public class CurriculumTopic {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "curriculum_topic_id")
    private UUID id;
    
    @Column(name = "curriculum_version_id", nullable = false)
    private UUID curriculumVersionId;

    @Column(name = "topic_id", nullable = false)
    private Long topicId;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder;
    
    @Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private Instant createdAt;
	
	@Column(name = "updated_at")
	@UpdateTimestamp
    private Instant updatedAt;

	public UUID getId() {
		return id;
	}

	public void setId(UUID id) {
		this.id = id;
	}

	public UUID getCurriculumVersionId() {
		return curriculumVersionId;
	}

	public void setCurriculumVersionId(UUID curriculumVersionId) {
		this.curriculumVersionId = curriculumVersionId;
	}

	public Long getTopicId() {
		return topicId;
	}

	public void setTopicId(Long topicId) {
		this.topicId = topicId;
	}

	public Integer getDisplayOrder() {
		return displayOrder;
	}

	public void setDisplayOrder(Integer displayOrder) {
		this.displayOrder = displayOrder;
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







