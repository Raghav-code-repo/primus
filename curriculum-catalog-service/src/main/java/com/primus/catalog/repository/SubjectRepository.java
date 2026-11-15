package com.primus.catalog.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.catalog.entity.Subject;

public interface SubjectRepository extends JpaRepository<Subject, Long> {
	
	// Spring Data JPA automatically generates the SQL "SELECT * FROM subject WHERE subjectCode = ?"
    Optional<Subject> findSubjectBySubjectCode(String code);

}
