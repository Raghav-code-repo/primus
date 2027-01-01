package com.primus.course.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.course.entity.LessonContent;

import java.util.*;

public interface LessonContentRepository extends JpaRepository<LessonContent, UUID> {
	List<LessonContent> findAllByLessonId(UUID lessonId);

	Optional<LessonContent> findByIdAndLessonId(UUID id, UUID lessonId);
	
	boolean existsByLessonIdAndContentVersionId(UUID lessonId, UUID contentVersionId);
}
