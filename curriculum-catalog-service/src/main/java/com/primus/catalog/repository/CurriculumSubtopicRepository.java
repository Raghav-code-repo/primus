package com.primus.catalog.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.catalog.entity.CurriculumSubtopic;

public interface CurriculumSubtopicRepository extends JpaRepository<CurriculumSubtopic, UUID> {
	
	// Spring Data JPA automatically generates the SQL "SELECT * FROM curriculum_subtopic WHERE curriculum_topic_id = ?"
    List<CurriculumSubtopic> findCurriculumSubtopicByCurriculumTopicId(UUID code);

}
