package com.primus.catalog.mapper;

import com.primus.catalog.dto.SubjectDto;
import com.primus.catalog.entity.Subject;

public class SubjectMapper {
	
	public static Subject mapToSubject(SubjectDto dto) {
		
		Subject subject = new Subject();
		subject.setId(dto.id());
		subject.setSubjectCode(dto.subjectCode());
		subject.setSubjectName(dto.subjectName());
		subject.setSubjectDescription(dto.subjectDescription());
		subject.setActive(dto.active());
		return subject;
	}

	public static SubjectDto mapToSubjectDto(Subject subject) {
		return new SubjectDto(subject.getId(),
				subject.getSubjectCode(),
				subject.getSubjectName(),
				subject.getSubjectDescription(),
				subject.isActive());
	}
	
	public static Subject copy(SubjectDto oldSubjecctDto, SubjectDto updatedSubjectDto) {
		Subject subject = new Subject();
		subject.setId(oldSubjecctDto.id());
		subject.setSubjectCode(updatedSubjectDto.subjectCode());
		subject.setSubjectName(updatedSubjectDto.subjectName());
		subject.setSubjectDescription(updatedSubjectDto.subjectDescription());
		subject.setActive(updatedSubjectDto.active());
		return subject;
	}

}
