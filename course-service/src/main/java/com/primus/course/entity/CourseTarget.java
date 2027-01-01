
package com.primus.course.entity;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "course_target", uniqueConstraints = @UniqueConstraint(columnNames = { "course_id",
		"curriculum_version_id" }))
public class CourseTarget {
	
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;
	
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "course_id")
	private Course course;
	
	@Column(name = "curriculum_version_id", nullable = false)
	private UUID curriculumVersionId;

	protected CourseTarget() {
	}

	public CourseTarget(Course c, UUID v) {
		this.course = c;
		this.curriculumVersionId = v;
	}

	public UUID getCurriculumVersionId() {
		return curriculumVersionId;
	}
}
