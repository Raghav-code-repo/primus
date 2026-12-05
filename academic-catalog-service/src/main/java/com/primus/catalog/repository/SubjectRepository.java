package com.primus.catalog.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.primus.catalog.entity.Subject;
public interface SubjectRepository extends JpaRepository<Subject, Long> {
	
	@Query(value = "SELECT nextval('subject_code_seq')", nativeQuery = true)
	Long getNextSubjectSequence();
	// Spring Data JPA automatically generates the SQL "SELECT * FROM subject WHERE subjectCode = ?"
    Optional<Subject> findSubjectBySubjectName(String name);
	boolean existsBySubjectAcronym(String sanitizedAcronym);
	boolean existsBySubjectAcronymAndIdNot(String acronym, Long id);
	boolean existsById(Long subjectId);
	
	Optional<Subject> findTopicBySubjectCode(String code);

}
