package com.primus.course.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.course.entity.LessonSubtopic;

import java.util.*;

public interface LessonSubtopicRepository extends JpaRepository<LessonSubtopic, UUID> {
	List<LessonSubtopic> findAllByLessonId(UUID lessonId);
	
	Optional<LessonSubtopic> findByIdAndLessonId(UUID id, UUID lessonId);
	
	boolean existsByLessonIdAndSubtopicId(UUID lessonId, UUID sid);
}
