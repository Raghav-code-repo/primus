package com.primus.catalog.service;

import java.util.List;

import com.primus.catalog.dto.CreateGradeRequest;
import com.primus.catalog.entity.Grade;


public interface GradeService {

	List<Grade> getAllGrades();
	Grade getGradeById(Long id);
	Grade createGrade(CreateGradeRequest req);
	Grade updateGrade(Long id, CreateGradeRequest updatedGradeReq);
	void deleteGrade(Long id);
	Grade activateGrade(Long programId);
	
	
}
