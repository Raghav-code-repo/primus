package com.primus.course.entity;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "course_lesson", uniqueConstraints = @UniqueConstraint(columnNames = { "module_id", "display_order" }))
public class CourseLesson {
	
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(name = "lesson_id")
	private UUID id;
	
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "module_id")
	private CourseModule module;
	
	@Column(name = "lesson_name", nullable = false, length = 200)
	private String lessonName;
	
	@Column(columnDefinition = "text")
	private String description;
	
	@Column(name = "estimated_duration_minutes")
	private Integer durationMinutes;
	
	@Column(name = "display_order", nullable = false)
	private int displayOrder;
	
	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private Enums.LessonStatus status = Enums.LessonStatus.DRAFT;

	public CourseLesson() {
	}

	public UUID getId() {
		return id;
	}

	public void setModule(CourseModule module) {
		this.module = module;
	}

	public CourseModule getModule() {
		return module;
	}

	public String getLessonName() {
		return lessonName;
	}

	public void setLessonName(String v) {
		lessonName = v;
	}

	public String getDescription() {
		return description;
	}

	public void setDescription(String v) {
		description = v;
	}

	public Integer getDurationMinutes() {
		return durationMinutes;
	}

	public void setDurationMinutes(Integer v) {
		durationMinutes = v;
	}

	public int getDisplayOrder() {
		return displayOrder;
	}

	public void setDisplayOrder(int v) {
		displayOrder = v;
	}

	public Enums.LessonStatus getStatus() {
		return status;
	}

	public void setStatus(Enums.LessonStatus v) {
		status = v;
	}
}
