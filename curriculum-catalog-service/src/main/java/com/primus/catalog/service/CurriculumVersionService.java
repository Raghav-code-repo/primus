package com.primus.catalog.service;

import java.util.List;
import java.util.UUID;

import com.primus.catalog.dto.CurriculumVersionDto;



public interface CurriculumVersionService {

	List<CurriculumVersionDto> getAllSyllabus();
	CurriculumVersionDto findSyllabusById(UUID id);
	CurriculumVersionDto createSyllabus(CurriculumVersionDto dto);
	CurriculumVersionDto updateSyllabus(UUID id, CurriculumVersionDto dto);
	void deleteSyllabus(UUID id);
	CurriculumVersionDto findSyllabusByProgramIdAndGradeIdAndSubjectIdAndVersionNo(Long pId, Long gId, Long sId, Integer vNo);
	
    
}
