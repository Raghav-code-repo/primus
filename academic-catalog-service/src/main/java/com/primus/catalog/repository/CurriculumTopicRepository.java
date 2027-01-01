package com.primus.catalog.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.catalog.entity.CurriculumTopic;

public interface CurriculumTopicRepository extends JpaRepository<CurriculumTopic, UUID> {
	
	// Spring Data JPA automatically generates the SQL "SELECT * FROM curriculum_topic WHERE curriculum_version_id = ?"
    Page<CurriculumTopic> findCurriculumTopicByCurriculumVersionId(UUID code, Pageable pageable);

    List<CurriculumTopic> findByCurriculumVersionId(UUID curriculumVersionId);

    boolean existsByTopicId(Long id);
    
    boolean existsByCurriculumVersionIdAndTopicId(UUID currVerId, Long topicId);
    
    boolean existsByCurriculumVersionIdAndTopicIdAndIdNot(UUID currVerId, Long topicId, UUID id);

}
