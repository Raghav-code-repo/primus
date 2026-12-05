package com.primus.catalog.service;

import java.util.List;

import com.primus.catalog.dto.CreateProgramRequest;
import com.primus.catalog.dto.UpdateProgramRequest;
import com.primus.catalog.entity.Program;

public interface ProgramService {
	
	List<Program> getAllPrograms();
	Program getProgramById(Long id);
	Program createProgram(CreateProgramRequest req);
	Program updateProgram(Long id, UpdateProgramRequest updatedProgramReq);
	void deleteProgram(Long id);
	Program findProgramByCode(String code);
	Program activateProgram(Long programId);

}
