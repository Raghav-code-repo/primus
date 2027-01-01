package com.primus.catalog.service;

import java.util.List;
import java.util.UUID;

import com.primus.catalog.dto.CreateCurriculumVersionRequest;
import com.primus.catalog.entity.CurriculumVersion;



	public interface CurriculumVersionService {

	List<CurriculumVersion> getAllSyllabus();
	CurriculumVersion findSyllabusById(UUID id);
	CurriculumVersion createSyllabus(CreateCurriculumVersionRequest req);
	CurriculumVersion updateSyllabus(UUID id, CreateCurriculumVersionRequest updatedCurrVerReq);
	void deleteSyllabus(UUID id);
	CurriculumVersion findSyllabusByProgramCodeAndGradeCodeAndSubjectCodeAndVersionNo(Long pId, Long gId, Long sId, String vNo);
	CurriculumVersion publishCurriculum(UUID id);
	
    
}
