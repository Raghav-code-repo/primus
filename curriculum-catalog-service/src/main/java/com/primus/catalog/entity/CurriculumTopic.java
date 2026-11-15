package com.primus.catalog.entity;

import java.util.UUID;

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

    // Getters, Setters, and Constructors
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

}







