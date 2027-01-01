package com.primus.catalog.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.primus.catalog.entity.Subtopic;

public interface SubtopicRepository extends JpaRepository<Subtopic, Long> {

	@Query("SELECT COUNT(s) FROM Subtopic s WHERE s.topicId = :topicId")
	long countTotalSubtopicsByTopicId(Long topicId);
	// Spring Data JPA automatically generates the SQL "SELECT * FROM subject WHERE subtopicCode = ?"
    Optional<Subtopic> findSubtopicBySubtopicCode(String code);
    
    boolean existsByTopicId(Long id);
    boolean existsByTopicIdAndSubtopicNameIgnoreCase(Long topicId, String subtopicName);
    boolean existsByTopicIdAndSubtopicNameIgnoreCaseAndIdNot(Long topicId, String subtopicName, Long id);
    boolean existsBySubtopicCode(String subtopicCode);

    List<Subtopic> findByTopicIdOrderBySubtopicNameAsc(Long topicId);

}