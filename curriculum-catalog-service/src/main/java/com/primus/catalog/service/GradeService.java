package com.primus.catalog.service;

import java.util.List;

import com.primus.catalog.dto.GradeDto;


public interface GradeService {

	List<GradeDto> getAllGrades();
	GradeDto getGradeById(Long id);
	GradeDto createGrade(GradeDto dto);
	GradeDto updateGrade(Long id, GradeDto updatedGradeDto);
	void deleteGrade(Long id);
	
	
}
