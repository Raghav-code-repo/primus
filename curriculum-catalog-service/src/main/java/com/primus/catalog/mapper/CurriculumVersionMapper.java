package com.primus.catalog.mapper;

import com.primus.catalog.dto.CurriculumVersionDto;
import com.primus.catalog.entity.CurriculumVersion;

public class CurriculumVersionMapper {
	
	public static CurriculumVersionDto mapToCurriculumVersionDto(CurriculumVersion syllabus) {
        return new CurriculumVersionDto(
        		syllabus.getId(),
        		syllabus.getProgramId(),
        		syllabus.getGradeId(),
        		syllabus.getSubjectId(),
        		syllabus.getVersionNo(),
        		syllabus.getVersionName(),
        		syllabus.getEffectiveFrom(),
        		syllabus.getEffectiveTo(),
        		syllabus.getStatus(),
        		syllabus.getCreatedAt(),
        		syllabus.getUpdatedAt()
        );
    }


	public static CurriculumVersion mapToCurriculumVersion(CurriculumVersionDto dto) {
		
		CurriculumVersion syllabus = new CurriculumVersion();
		
		syllabus.setProgramId(dto.programId());
		syllabus.setGradeId(dto.gradeId());
		syllabus.setSubjectId(dto.subjectId());
		syllabus.setVersionNo(dto.versionNo());
		syllabus.setVersionName(dto.versionName());
		syllabus.setEffectiveFrom(dto.effectiveFrom());
		syllabus.setEffectiveTo(dto.effectiveTo());
		syllabus.setStatus(dto.status());
		
		return syllabus;
	}
	
	public static CurriculumVersion copy(CurriculumVersionDto oldSyllabusDto, CurriculumVersionDto updatedSyllabusDto) {
		CurriculumVersion syllabus = new CurriculumVersion();
		syllabus.setId(oldSyllabusDto.id());
		syllabus.setProgramId(updatedSyllabusDto.programId());
		syllabus.setGradeId(updatedSyllabusDto.gradeId());
		syllabus.setSubjectId(updatedSyllabusDto.subjectId());
		syllabus.setVersionNo(updatedSyllabusDto.versionNo());
		syllabus.setVersionName(updatedSyllabusDto.versionName());
		syllabus.setEffectiveFrom(updatedSyllabusDto.effectiveFrom());
		syllabus.setEffectiveTo(updatedSyllabusDto.effectiveTo());
		syllabus.setStatus(updatedSyllabusDto.status());
		return syllabus;
	}

}
