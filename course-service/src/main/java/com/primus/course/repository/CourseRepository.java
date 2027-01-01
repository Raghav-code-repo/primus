package com.primus.course.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.course.entity.Course;
import com.primus.course.entity.Enums.CourseDifficultyLevel;
import com.primus.course.entity.Enums.CourseStatus;
import com.primus.course.entity.Enums.CourseType;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CourseRepository extends JpaRepository<Course, UUID> {
	
	long countByCourseCodeStartingWith(String prefix); 
	
	Optional<Course> findByIdAndDeletedFalse(UUID id);

	boolean existsByCourseCodeAndDeletedFalse(String code);

	List<Course> findAllByDeletedFalse();
	
	boolean existsByCourseNameIgnoreCaseAndDifficultyLevelAndCourseTypeAndStatusNot(
	        String courseName, CourseDifficultyLevel difficultyLevel, CourseType courseType, CourseStatus excludedStatus);
	
	boolean existsByCourseNameIgnoreCaseAndDifficultyLevelAndCourseTypeAndStatusNotAndIdNot(
	        String courseName, CourseDifficultyLevel difficultyLevel, CourseType courseType, CourseStatus excludedStatus, UUID id);
	
	long countByStatus(CourseStatus status);
}