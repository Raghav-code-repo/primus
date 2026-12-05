package com.primus.catalog.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.catalog.entity.Grade;

public interface GradeRepository extends JpaRepository<Grade, Long> {

	boolean existsByGradeNumber(Integer gradeNumber);

	boolean existsById(Long gradeId);
	
	boolean existsByGradeCode(String gradeCode);

	boolean existsByGradeNumberAndIdNot(Integer gradeNumber, Long id);

	boolean existsByGradeCodeAndIdNot(String regeneratedCode, Long id);

}
