package com.primus.catalog.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.catalog.entity.Grade;

public interface GradeRepository extends JpaRepository<Grade, Long> {

}
