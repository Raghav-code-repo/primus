package com.primus.catalog.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.catalog.entity.Program;

public interface ProgramRepository extends JpaRepository<Program, Long>{


	 // Spring Data JPA automatically generates the SQL "SELECT * FROM program WHERE programCode = ?"
    Optional<Program> findProgramByProgramCode(String code);
}
