package com.primus.course.repository;


import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.course.entity.CourseModule;

import java.util.*;

public interface CourseModuleRepository extends JpaRepository<CourseModule, UUID> {
	
	List<CourseModule> findAllByCourseId(UUID courseId);
	
	List<CourseModule> findAllByCourseIdOrderByDisplayOrder(UUID courseId);

	Optional<CourseModule> findByIdAndCourseId(UUID id, UUID courseId);
	
    boolean existsByCourseIdAndModuleNameIgnoreCase(UUID courseId, String moduleName);

    boolean existsByCourseIdAndDisplayOrder(UUID courseId, int displayOrder);
	
	long countByCourseId(UUID courseId);
}
