package com.primus.catalog.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.primus.catalog.entity.Program;

public interface ProgramRepository extends JpaRepository<Program, Long>{


	@Query(value = "SELECT nextval('program_code_seq')", nativeQuery = true)
    Long getNextProgramSequence();
	 // Spring Data JPA automatically generates the SQL "SELECT * FROM program WHERE programCode = ?"
    Optional<Program> findProgramByProgramCode(String code);
    
    boolean existsById(Long programdId);
}
