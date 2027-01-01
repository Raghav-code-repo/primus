package com.primus.course.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import com.primus.course.entity.Enums;


public final class Responses {
	private Responses() {
	}

	public record CourseTargetView(
			UUID id, 
			String courseCode, 
			String courseName, 
			String description, 
			Enums.CourseDifficultyLevel difficultyLevel,
			Enums.CourseType courseType,
			Enums.CourseStatus status, 
			long version, 
			List<UUID> curriculumVersionIds) {
	}

	public record ModuleView(
			UUID id, 
			String moduleName, 
			String description, 
			int displayOrder) {
	}
	
	public record CourseModuleView(
			UUID id, 
			String courseCode, 
			String courseName, 
			String description, 
			Enums.CourseDifficultyLevel difficultyLevel,
			Enums.CourseType courseType,
			Enums.CourseStatus status, 
			List<ModuleView> moduleViews) {
	}

	public record LessonView(
			UUID id, 
			String lessonName, 
			String description, 
			Integer durationMinutes,
			int displayOrder) {
	}
	
	public record ModuleLessonView(
			
			UUID id, 
			String moduleName, 
			String description, 
			int displayOrder,
			List<LessonView> lessonViews) {
	}
	
	public record LessonSubtopicsView(
			UUID id, 
			String lessonName, 
			String description, 
			Integer durationMinutes,
			int displayOrder,
			List<UUID> subtopicIds) {
	}
	
	public record LessonSubtopicView(
			UUID id, 
			String lessonName, 
			String description, 
			Integer durationMinutes,
			int displayOrder,
			UUID subtopicId) {
	}
	
	public record LessonContentsView(
			UUID id, 
			String lessonName, 
			String description, 
			Integer durationMinutes,
			int displayOrder,
			List<ContentRef> resources) {
	}
	
	public record ContentRef(
			UUID id,
			UUID contentId, 
			UUID contentVersionId,
			int displayOrder) {
	}
	
	public record LessonContentView(
			UUID id, 
			String lessonName, 
			String description, 
			Integer durationMinutes,
			int displayOrder,
			ContentRef resource) {
	}

	public record OfferingView(
			UUID id, 
			String offeringCode, 
			String offeringName, 
			LocalDate startDate,
			LocalDate endDate, 
			Enums.DeliveryMode deliveryMode,
			Enums.BatchType batchType,
			Enums.OfferingStatus status) {
	}

	public record SessionView(
			UUID id, 
			String title,
			LocalDate sessionDate,
			LocalTime startTime, 
			LocalTime endTime,
			UUID lessonId,
			UUID teacherId,
			Enums.SessionStatus status) {
	}
}