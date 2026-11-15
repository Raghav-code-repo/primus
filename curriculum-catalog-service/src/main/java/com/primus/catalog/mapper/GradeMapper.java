package com.primus.catalog.mapper;

import com.primus.catalog.dto.GradeDto;
import com.primus.catalog.entity.Grade;

public class GradeMapper {

	public static Grade mapToGrade(GradeDto dto) {
		Grade grade = new Grade();
		grade.setId(dto.id());
		grade.setGradeNumber(dto.gradeNumber());
		grade.setGradeName(dto.gradeName());
		grade.setActive(dto.active());
		return grade;
	}

	public static GradeDto mapToGradeDto(Grade grade) {
		return new GradeDto(grade.getId(),
				grade.getGradeNumber(),
				grade.getGradeName(),
				grade.isActive());
	}
	
	public static Grade copy(GradeDto oldGradeDto, GradeDto updatedGradeDto) {
		Grade grade = new Grade();
		grade.setId(oldGradeDto.id());
		grade.setGradeNumber(updatedGradeDto.gradeNumber());
		grade.setGradeName(updatedGradeDto.gradeName());
		grade.setActive(updatedGradeDto.active());
		return grade;
	}

}
