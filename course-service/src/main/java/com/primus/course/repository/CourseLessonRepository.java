package com.primus.course.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.course.entity.CourseLesson;
import com.primus.course.entity.CourseModule;

import java.util.*;

public interface CourseLessonRepository extends JpaRepository<CourseLesson, UUID> {
	
	boolean existsByModuleIn(Collection<CourseModule> modules);
	
	List<CourseLesson> findAllByModuleIdOrderByDisplayOrder(UUID moduleId);

	Optional<CourseLesson> findByIdAndModuleId(UUID id, UUID moduleId);
	
	boolean existsByModuleIdAndDisplayOrder(UUID moduleId, Integer displayOrder);

    long countByModuleId(UUID moduleId);
}
