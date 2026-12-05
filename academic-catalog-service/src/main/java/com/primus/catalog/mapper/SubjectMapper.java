package com.primus.catalog.mapper;

import com.primus.catalog.dto.CreateSubjectRequest;
import com.primus.catalog.entity.Subject;

public class SubjectMapper {
	
	public static Subject mapToSubject(CreateSubjectRequest req) {
		
		Subject subject = new Subject();
		subject.setSubjectName(req.subjectName());
		subject.setSubjectAcronym(req.subjectAcronym());
		subject.setSubjectStream(req.subjectStream());
		subject.setSubjectDescription(req.subjectDescription());
		return subject;
	}

}
