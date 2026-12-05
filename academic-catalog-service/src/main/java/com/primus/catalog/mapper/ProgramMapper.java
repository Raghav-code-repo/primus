package com.primus.catalog.mapper;

import com.primus.catalog.dto.CreateProgramRequest;
import com.primus.catalog.entity.Program;

public class ProgramMapper {
	
	public static Program mapToProgram(CreateProgramRequest req) {
		Program prg = new Program();
		prg.setProgramCategory(req.programCategory());
		prg.setProgramAcronym(req.programAcronym());
		prg.setProgramName(req.programName());
		prg.setProgramDescription(req.programDescription());
		
		return prg;
		
	}
	
}
