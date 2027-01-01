package com.primus.catalog.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.primus.catalog.entity.Topic;

import jakarta.persistence.LockModeType;

public interface TopicRepository extends JpaRepository<Topic, Long> {

	@Query(value = "SELECT nextval('topic_code_seq')", nativeQuery = true)
	Long getNextTopicSequence();
	// Spring Data JPA automatically generates the SQL "SELECT * FROM subject WHERE topicCode = ?"
    Optional<Topic> findTopicByTopicCode(String code);
    
    boolean existsByTopicCode(String regeneratedCode);
    
    boolean existsBySubjectIdAndTopicNameIgnoreCaseAndIdNot(Long subjectId, String title, Long id);
    
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Topic t WHERE t.id = :id")
    Optional<Topic> findByIdWithLock(@Param("id") Long id);

    List<Topic> findBySubjectIdOrderByTopicNameAsc(Long subjectId);

}
