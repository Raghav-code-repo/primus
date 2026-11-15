package com.primus.catalog.mapper;

import com.primus.catalog.dto.ProgramDto;
import com.primus.catalog.entity.Program;

public class ProgramMapper {
	
	public static ProgramDto mapToProgramDto(Program program) {
		return new ProgramDto(
				program.getId(),
				program.getProgramCode(),
				program.getProgramName(),
				program.getDescription(),
				program.isActive()
				);
		
	}
	
	public static Program mapToProgram(ProgramDto prorgamDto) {
		return new Program(prorgamDto.id(), prorgamDto.programCode(), prorgamDto.programName(), prorgamDto.programDescription(), prorgamDto.active());
		
	}
	
	public static Program copy(ProgramDto oldProgramDto, ProgramDto updatedProgramDto) {
		return new Program(oldProgramDto.id(), updatedProgramDto.programCode(), updatedProgramDto.programName(),
				updatedProgramDto.programDescription(), updatedProgramDto.active());
	}
	
	

}
