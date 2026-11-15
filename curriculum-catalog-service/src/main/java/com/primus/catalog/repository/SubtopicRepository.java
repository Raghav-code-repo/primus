package com.primus.catalog.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.catalog.entity.Subtopic;

public interface SubtopicRepository extends JpaRepository<Subtopic, Long> {

	// Spring Data JPA automatically generates the SQL "SELECT * FROM subject WHERE subtopicCode = ?"
    Optional<Subtopic> findSubtopicBySubtopicCode(String code);
}
