package com.primus.course.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import com.primus.course.entity.Enums;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public final class Requests {
	private Requests() {
	}

	public record CourseCreate(
			
			@NotBlank(message = "Course name is required")
			String courseName, 
			
			String courseDescription, 
			
//			BEGINNER, INTERMEDIATE, ADVANCED
			@NotNull(message = "Difficulty level is required")
			Enums.CourseDifficultyLevel difficultyLevel,
			
//			FOUNDATION/REGULAR/CRASHCOURSE
			@NotNull(message = "Course Type is required")
			Enums.CourseType courseType
			
			) {
	}
	
	public record CourseTarget(
			
			@NotEmpty(message="Target curriculum must not be empty") 
			List<UUID> curriculumVersionIds
			) {
		
	}

	public record ModuleCreate(
			@NotBlank(message = "Module name is required") 
			String moduleName, 
			
			String description,
			
			@NotNull(message = "DisplayOrder is required")
			@Positive(message="DisplayOrder must be greater than 0") 
			Integer displayOrder) {
	}

	public record LessonCreate(
			@NotBlank(message = "Lesson name is required") 
			String lessonName, 
			
			String description,
			
			@NotNull(message = "Lesson duration is required")
			@Positive(message="Lesson duration must be greater than 0") 
			Integer durationMinutes, 
			
			@NotNull(message = "DisplayOrder is required")
			@Positive(message="DisplayOrder must be greater than 0") 
			Integer displayOrder, 
			
			List<UUID> subtopicIds,
			
			List<ContentRef> resources) {
	}

	public record ContentRef(
			@NotNull(message = "Content is required") 
			UUID contentId, 
			
			@NotNull(message = "Content version is required") 
			UUID contentVersionId,
			
			@NotNull(message = "DisplayOrder is required")
			@Positive(message="DisplayOrder must be greater than 0") 
			int displayOrder) {
	}
	
	public record LessonSubopic(
			
			@NotEmpty(message="Lesson subtopic is required") 
			List<UUID> subtopicIds
			) {
		
	}
	
	public record LessonResource(
			
			@NotEmpty(message="Lesson resource is required") 
			List<ContentRef> resources
			) {
		
	}

	public record OfferingCreate(
			@NotBlank(message = "Offering name is required") 
			String offeringName,
			
			@NotNull(message = "Start date is required") 
			LocalDate startDate, 
			
			LocalDate endDate,
			
			@Positive(message="Max students must be greater than 0") 
			Integer maxStudents,
			
			@NotNull(message = "Delivery mode is required")
			Enums.DeliveryMode deliveryMode,
			
			@NotNull(message = "Batch type is required")
			Enums.BatchType batchType) {
	}

	public record SessionCreate(
			@NotBlank(message = "Session title is required") 
			String title,
			
			@NotNull(message = "First class date is required") 
			LocalDate firstClassDate,
		    
			@NotNull(message = "Last class date is required") 
			LocalDate lastClassDate,
			
			@NotNull(message = "Start time is required") 
			LocalTime startTime, 
			
			@NotNull(message = "End time is required") 
			LocalTime endTime,
			
			LocalDate sessionDate, // Optional override when updating a single occurrence date
			
			UUID lessonId,
			
			UUID teacherId,
			
			Enums.SessionGenerationStrategy sessionGenerationStrategy) {
			
	}
}