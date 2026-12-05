package com.primus.catalog.service;

import java.util.List;

import com.primus.catalog.dto.CreateSubjectRequest;
import com.primus.catalog.entity.Subject;

public interface SubjectService {
	
	List<Subject> getAllSubjects();
	Subject getSubjectById(Long id);
	Subject createSubject(CreateSubjectRequest req);
	Subject updateSubject(Long id, CreateSubjectRequest updatedSubjectReq);
	void deleteSubject(Long id);
	Subject findSubjectBySubjectName(String code);
	Subject activateSubject(Long id);

}
