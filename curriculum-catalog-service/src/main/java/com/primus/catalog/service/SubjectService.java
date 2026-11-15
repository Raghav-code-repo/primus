package com.primus.catalog.service;

import java.util.List;

import com.primus.catalog.dto.SubjectDto;

public interface SubjectService {
	
	List<SubjectDto> getAllSubjects();
	SubjectDto getSubjectById(Long id);
	SubjectDto createSubject(SubjectDto dto);
	SubjectDto updateSubject(Long id, SubjectDto updatedSubjectDto);
	void deleteSubject(Long id);
	SubjectDto findSubjectByName(String code);

}
