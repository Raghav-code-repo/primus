package com.primus.catalog.service;

import java.util.List;

import com.primus.catalog.dto.ProgramDto;

public interface ProgramService {
	
	List<ProgramDto> getAllPrograms();
	ProgramDto getProgramById(Long id);
	ProgramDto createProgram(ProgramDto dto);
	ProgramDto updateProgram(Long id, ProgramDto updatedProgramDto);
	void deleteProgram(Long id);
	ProgramDto findProgramByCode(String code);

}
