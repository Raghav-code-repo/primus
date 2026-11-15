package com.primus.catalog.entity;

import java.util.UUID;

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

	// Getters, Setters, and Constructors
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

}






