package com.primus.course.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "course")
public class Course {
	
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(name = "course_id")
	private UUID id;
	
//	We will adopt this pattern while creating courseCode:CRS-{TRACK}-{GRADE}-{SUBJECT}-{LEVEL}-
//	TRACK = (HYD=Multi-Program Course) or (BRD=Board-focused single-program track) or (CMP = Competitive Exam track)
//	CRS-HYB-06-MATH-FND-001 >Hybrid / Multi-Program Course, Grade 06, Math,
//	CRS-BRD-06-MATH-FND-001 (BRD = Board-focused single-program track)
//	CRS-CMP-06-MATH-ADV-002 (CMP = Competitive Exam track)
	@Column(name = "course_code", unique = true, length = 50)
	private String courseCode;
	
	@Column(name = "course_name", nullable = false, length = 200)
	private String courseName;
	
	@Column(name = "course_description", columnDefinition = "text")
	private String courseDescription;
	
	@Enumerated(EnumType.STRING)
	@Column(name = "difficulty_level", nullable = false, length = 30)
	private Enums.CourseDifficultyLevel difficultyLevel = Enums.CourseDifficultyLevel.ADVANCED;
	
	@Enumerated(EnumType.STRING)
	@Column(name = "course_type", nullable = false, length = 20)
	private Enums.CourseType courseType = Enums.CourseType.REGULAR;
	
	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private Enums.CourseStatus status = Enums.CourseStatus.DRAFT;
	
	@Column(name = "is_deleted", nullable = false)
	private boolean deleted = false;
	
	@Version
	private long version;
	
	@Column(name = "created_at", nullable = false, updatable = false)
	
	private Instant createdAt;
	
	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	@PrePersist
	void create() {
		createdAt = Instant.now();
		updatedAt = createdAt;
	}

	@PreUpdate
	void update() {
		updatedAt = Instant.now();
	}

	public UUID getId() {
		return id;
	}

	public String getCourseCode() {
		return courseCode;
	}

	public void setCourseCode(String v) {
		courseCode = v;
	}

	public String getCourseName() {
		return courseName;
	}

	public void setCourseName(String v) {
		courseName = v;
	}

	public String getCourseDescription() {
		return courseDescription;
	}

	public void setCourseDescription(String courseDescription) {
		this.courseDescription = courseDescription;
	}

	
	public Enums.CourseDifficultyLevel getDifficultyLevel() {
		return difficultyLevel;
	}

	public void setDifficultyLevel(Enums.CourseDifficultyLevel difficultyLevel) {
		this.difficultyLevel = difficultyLevel;
	}

	

	public Enums.CourseType getCourseType() {
		return courseType;
	}

	public void setCourseType(Enums.CourseType courseType) {
		this.courseType = courseType;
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

	public void setId(UUID id) {
		this.id = id;
	}

	public void setVersion(long version) {
		this.version = version;
	}

	public Enums.CourseStatus getStatus() {
		return status;
	}

	public void setStatus(Enums.CourseStatus v) {
		status = v;
	}

	public boolean isDeleted() {
		return deleted;
	}

	public void setDeleted(boolean v) {
		deleted = v;
	}

	public long getVersion() {
		return version;
	}
}