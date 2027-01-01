package com.primus.catalog.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.primus.catalog.entity.CurriculumSubtopic;

public interface CurriculumSubtopicRepository extends JpaRepository<CurriculumSubtopic, UUID> {
	
	// Spring Data JPA automatically generates the SQL "SELECT * FROM curriculum_subtopic WHERE curriculum_topic_id = ?"
    Page<CurriculumSubtopic> findCurriculumSubtopicByCurriculumTopicId(UUID code, Pageable pageable);

    List<CurriculumSubtopic> findByCurriculumTopicId(UUID curriculumTopicId);

    boolean existsBySubtopicId(Long subtopicId);

    boolean existsByCurriculumTopicIdAndSubtopicId(UUID curriculumTopicId, Long subtopicId);

    boolean existsByCurriculumTopicIdAndSubtopicIdAndIdNot(UUID curriculumTopicId, Long subtopicId, UUID id);

	@Modifying
	@Query("DELETE FROM CurriculumSubtopic c WHERE c.curriculumTopicId = :curriculumTopicId")
	int deleteByCurriculumTopicId(@Param("curriculumTopicId") UUID curriculumTopicId);

}
