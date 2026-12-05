package com.primus.catalog.mapper;

import com.primus.catalog.dto.CreateGradeRequest;
import com.primus.catalog.entity.Grade;

public class GradeMapper {

	public static Grade mapToGrade(CreateGradeRequest req) {
		Grade grade = new Grade();
		grade.setGradeNumber(req.gradeNumber());
		grade.setGradeName(req.gradeName());
		grade.setGradeStage(req.gradeStage());
		return grade;
	}

}
