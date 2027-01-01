package com.primus.catalog.entity;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.*;

@Entity
@Table(name = "curriculum_subtopic")
public class CurriculumSubtopic {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "curriculum_subtopic_id")
    private UUID id;

    @Column(name = "curriculum_topic_id", nullable = false)
    private UUID curriculumTopicId;

    @Column(name = "subtopic_id", nullable = false)
    private Long subtopicId;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder;
    
    @Column(name = "subtopic_description", length = 1000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private CatalogStatus status;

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

	public UUID getCurriculumTopicId() {
		return curriculumTopicId;
	}

	public void setCurriculumTopicId(UUID curriculumTopicId) {
		this.curriculumTopicId = curriculumTopicId;
	}

	public Long getSubtopicId() {
		return subtopicId;
	}

	public void setSubtopicId(Long subtopicId) {
		this.subtopicId = subtopicId;
	}

	public Integer getDisplayOrder() {
		return displayOrder;
	}

	public void setDisplayOrder(Integer displayOrder) {
		this.displayOrder = displayOrder;
	}

	public String getDescription() {
		return description;
	}

	public void setDescription(String description) {
		this.description = description;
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





