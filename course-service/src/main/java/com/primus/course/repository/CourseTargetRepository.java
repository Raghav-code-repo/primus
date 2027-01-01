package com.primus.course.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.course.entity.CourseTarget;

import java.util.*;

public interface CourseTargetRepository extends JpaRepository<CourseTarget, UUID> {
	List<CourseTarget> findAllByCourseId(UUID courseId);

	void deleteAllByCourseId(UUID courseId);
	
	boolean existsByCourseIdAndCurriculumVersionId(UUID courseId, UUID curriculumVersionId);
	
	long countByCourseId(UUID courseId);
}
