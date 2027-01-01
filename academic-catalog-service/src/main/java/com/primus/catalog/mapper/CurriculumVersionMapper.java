package com.primus.catalog.mapper;

import com.primus.catalog.dto.CreateCurriculumVersionRequest;
import com.primus.catalog.entity.CurriculumVersion;

public class CurriculumVersionMapper {

	public static CurriculumVersion mapToCurriculumVersion(CreateCurriculumVersionRequest req) {
		
		CurriculumVersion syllabus = new CurriculumVersion();
		
		syllabus.setProgramId(req.programId());
		syllabus.setGradeId(req.gradeId());
		syllabus.setSubjectId(req.subjectId());
		syllabus.setVersionNo(req.versionNo());
		syllabus.setVersionName(req.versionName());
		syllabus.setEffectiveFrom(req.effectiveFrom());
		syllabus.setEffectiveTo(req.effectiveTo());
		syllabus.setStatus(req.status());
		
		return syllabus;
	}
	
	public static CurriculumVersion copy(CurriculumVersion oldSyllabusDto, CreateCurriculumVersionRequest req) {
		CurriculumVersion syllabus = new CurriculumVersion();
		syllabus.setId(oldSyllabusDto.getId());
		syllabus.setProgramId(req.programId());
		syllabus.setGradeId(req.gradeId());
		syllabus.setSubjectId(req.subjectId());
		syllabus.setVersionNo(req.versionNo());
		syllabus.setVersionName(req.versionName());
		syllabus.setEffectiveFrom(req.effectiveFrom());
		syllabus.setEffectiveTo(req.effectiveTo());
		syllabus.setStatus(oldSyllabusDto.getStatus());
		return syllabus;
	}

}
