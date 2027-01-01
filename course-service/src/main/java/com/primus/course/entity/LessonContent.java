package com.primus.course.entity;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "lesson_content", uniqueConstraints = @UniqueConstraint(columnNames = { "lesson_id",
		"content_version_id" }))
public class LessonContent {
	
	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;
	
	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "lesson_id")
	private CourseLesson lesson;
	
	@Column(name = "content_id", nullable = false)
	private UUID contentId;
	
	@Column(name = "content_version_id", nullable = false)
	private UUID contentVersionId;
	
	@Column(name = "display_order", nullable = false)
	private int displayOrder;

	protected LessonContent() {
	}

	public LessonContent(CourseLesson l, UUID c, UUID v, int o) {
		this.lesson = l;
		this.contentId = c;
		this.contentVersionId = v;
		this.displayOrder = o;
	}

	public UUID getId() {
		return id;
	}
	
	public CourseLesson getLesson() {
		return lesson;
	}

	public UUID getContentId() {
		return contentId;
	}

	public UUID getContentVersionId() {
		return contentVersionId;
	}

	public int getDisplayOrder() {
		return displayOrder;
	}
	
	
	
}
