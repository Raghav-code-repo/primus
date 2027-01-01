package com.primus.course.entity;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "lesson_curriculum_subtopic", uniqueConstraints = @UniqueConstraint(columnNames = { "lesson_id",
		"curriculum_subtopic_id" }))
public class LessonSubtopic {
	
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;
	
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "lesson_id")
	private CourseLesson lesson;
	
	@Column(name = "curriculum_subtopic_id", nullable = false)
	private UUID subtopicId;

	protected LessonSubtopic() {
	}

	public LessonSubtopic(CourseLesson l, UUID s) {
		this.lesson = l;
		this.subtopicId = s;
	}

	public UUID getSubtopicId() {
		return subtopicId;
	}

	public UUID getId() {
		return id;
	}

	public CourseLesson getLesson() {
		return lesson;
	}
	
	
	
	
	
	
}
