package com.primus.course.entity;

public final class Enums {
	
	private Enums() {
	}
	
	public enum CourseDifficultyLevel {
		BEGINNER, INTERMEDIATE, ADVANCED
	}
	
	public enum CourseType {
		FOUNDATION, REGULAR, CRASHCOURSE
	}

	public enum CourseStatus {
		DRAFT, READY_FOR_REVIEW, PUBLISHED, ARCHIVED
	}

	public enum LessonStatus {
		DRAFT, PUBLISHED, ARCHIVED
	}
	
//	DRAFT 			-Offering created, but classes have not started.
//	OPEN  			- enrollment or registration is open to students
//	IN_PROGRESS		-Teaching delivery has started.
//	COMPLETED		-All planned teaching activities are completed.
//	CANCELLED		-Offering has been cancelled.
	public enum OfferingStatus {
		DRAFT, OPEN, IN_PROGRESS, COMPLETED, CANCELLED
	}

	public enum DeliveryMode {
		ONLINE, OFFLINE, HYBRID
	}
	
	public enum BatchType {
		WEEKEND, WEEKDAY, CRASH
	}

	public enum SessionStatus {
		SCHEDULED, COMPLETED, CANCELLED
	}
	
	public enum SessionGenerationStrategy{
		SINGLE,
	    DAILY,
	    WEEKDAY,       // Monday to Friday
	    WEEKEND,       // Saturday and Sunday
	    ALTERNATE_DAY  // Every 2nd day starting from firstClassDate
	}
}
