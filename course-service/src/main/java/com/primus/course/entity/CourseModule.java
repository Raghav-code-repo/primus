package com.primus.course.entity;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "course_module", uniqueConstraints = {
		@UniqueConstraint(columnNames = { "course_id", "display_order" }),
		@UniqueConstraint(columnNames = { "course_id", "LOWER(TRIM(module_name))" }),
})
public class CourseModule {
	
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(name = "module_id")
	private UUID id;
	
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "course_id")
	private Course course;
	
	@Column(name = "module_name", nullable = false, length = 200)
	private String moduleName;
	
	@Column(columnDefinition = "text")
	private String description;
	
	@Column(name = "display_order", nullable = false)
	private int displayOrder;

	public CourseModule() {
	}

	public UUID getId() {
		return id;
	}

	public Course getCourse() {
		return course;
	}

	public void setCourse(Course course) {
		this.course = course;
	}

	public String getModuleName() {
		return moduleName;
	}

	public void setModuleName(String v) {
		moduleName = v;
	}

	public String getDescription() {
		return description;
	}

	public void setDescription(String v) {
		description = v;
	}

	public int getDisplayOrder() {
		return displayOrder;
	}

	public void setDisplayOrder(int v) {
		displayOrder = v;
	}
}
