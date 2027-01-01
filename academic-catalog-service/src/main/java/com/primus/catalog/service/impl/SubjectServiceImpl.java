package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.CreateSubjectRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.Subject;
import com.primus.catalog.exception.AcademicException;
import com.primus.catalog.mapper.SubjectMapper;
import com.primus.catalog.repository.CurriculumVersionRepository;
import com.primus.catalog.repository.SubjectRepository;
import com.primus.catalog.service.SubjectService;

@Service
public class SubjectServiceImpl implements SubjectService {

	private static final Logger log = LoggerFactory.getLogger(SubjectServiceImpl.class);
	private final SubjectRepository subjectRepository;
	private final CurriculumVersionRepository currVerrepository;

	public SubjectServiceImpl(SubjectRepository subjectRepository, CurriculumVersionRepository currVerrepository) {
		super();
		this.subjectRepository = subjectRepository;
		this.currVerrepository = currVerrepository;
	}

	@Override
	public List<Subject> getAllSubjects() {
		List<Subject> subjects = subjectRepository.findAll();
		return subjects;
	}

	@Override
	public Subject getSubjectById(Long id) {
		Subject subject = subjectRepository.findById(id).orElseThrow(() -> AcademicException.missing("Subject does not exist with id: " + id));
		return subject;
	}

	@Override
	public Subject createSubject(CreateSubjectRequest req) {
		validate(req);
		
		String sanitizedAcronym = req.subjectAcronym();
	    if (sanitizedAcronym.length() < 3 || sanitizedAcronym.length() > 4) {
	    	throw AcademicException.conflict("Subject acronym must be 3 to 4 uppercase letters (e.g., 'MATH', 'SCI', 'PHYS').");
	    }

	    if (subjectRepository.existsBySubjectAcronym(sanitizedAcronym)) {
	    	throw AcademicException.conflict("Subject acronym '" + sanitizedAcronym + "' is already registered.");
	    }
	    Long seq = subjectRepository.getNextSubjectSequence();
	    // Output example: SUBJ-STM-MATH-001
	    String generatedCode = String.format("SUBJ-%s-%s-%03d", req.subjectStream().getCode(), sanitizedAcronym, seq);
		
		Subject subject = SubjectMapper.mapToSubject(req);
		subject.setSubjectCode(generatedCode);
		Subject savedSubject = subjectRepository.save(subject);
		return savedSubject;
	}

	@Override
	public Subject updateSubject(Long id, CreateSubjectRequest updatedSubjectReq) {
//		write validation logic to check if subject to be udpated already exist or any other business logic here
		Subject subject = getSubjectById(id);

	    String sanitizedAcronym = updatedSubjectReq.subjectAcronym().trim().toUpperCase();
	    boolean structuralChangeRequested =
	            !subject.getSubjectAcronym().equals(sanitizedAcronym) ||
	            subject.getSubjectStream() != updatedSubjectReq.subjectStream();

	    if (structuralChangeRequested) {
	        // 1. Block structural edits if Subject is already ACTIVE or ARCHIVED
	        if (subject.getStatus() != CatalogStatus.DRAFT) {
	            throw AcademicException.conflict("Cannot modify acronym, stream, or subjectCode once Subject status is " + subject.getStatus() + ".");
	        }

	        // 2. Block structural edits if any Curriculum version already references this Subject
	        if (currVerrepository.existsBySubjectId(subject.getId())) {
	            throw AcademicException.conflict("Cannot modify acronym or stream because Curriculum are already mapped to this Subject.");
	        }

	        // 3. Enforce acronym uniqueness excluding the current Subject
	        if (subjectRepository.existsBySubjectAcronymAndIdNot(sanitizedAcronym, id)) {
	            throw AcademicException.conflict("Subject acronym '" + sanitizedAcronym + "' is already registered.");
	        }

	        // 4. Preserve original sequence suffix and regenerate canonical subjectCode
	        String existingSeqSuffix = subject.getSubjectCode()
	                .substring(subject.getSubjectCode().lastIndexOf('-') + 1);
	        String regeneratedCode = String.format(
	                "SUBJ-%s-%s-%s",
	                updatedSubjectReq.subjectStream().getCode(),
	                sanitizedAcronym,
	                existingSeqSuffix
	        );

	        subject.setSubjectAcronym(updatedSubjectReq.subjectAcronym());
	        subject.setSubjectStream(updatedSubjectReq.subjectStream());
	        subject.setSubjectCode(regeneratedCode);
		
	    }
	    
	 // Cosmetic display name update is permitted in both DRAFT and ACTIVE states
	    subject.setSubjectName(updatedSubjectReq.subjectName().trim());

	    return subjectRepository.save(subject);
	}
	
	public Subject activateSubject(Long subjId) {
	    Subject subject = subjectRepository.findById(subjId).orElseThrow(() -> AcademicException.missing("Subject not found: " + subjId));

	    if (subject.getStatus() != CatalogStatus.DRAFT) {
	        throw AcademicException.conflict("Only DRAFT subject can be activated.");
	    }
	    if (!currVerrepository.existsBySubjectId(subject.getId())) {
	        throw AcademicException.conflict("Cannot activate an empty Subject with no mapped curriculum/topics/subtopics/courses.");
	    }

	    subject.setStatus(CatalogStatus.ACTIVE);
	    return subjectRepository.save(subject);
	}

	@Override
	public void deleteSubject(Long id) {
		String responseMesssage = null;
		Subject subject = getSubjectById(id);
		if(isSubjectInUse(subject)) {
			responseMesssage = "Subject:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, subject.getSubjectCode());
			log.info(responseMesssage);
			throw AcademicException.conflict(responseMesssage);
		}else {
			subjectRepository.deleteById(id);
			responseMesssage = "Subject:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, subject.getSubjectCode());
			log.info(responseMesssage);
		}
		
	}

	@Override
	public Subject findSubjectBySubjectName(String name) {
		Subject subject = subjectRepository.findSubjectBySubjectName(name).orElseThrow(() -> AcademicException.conflict("Subject does not exist with name: " + name));
		return subject;
	}
	
	private boolean isSubjectInUse(Subject subject) {
		if (subject.getStatus() != CatalogStatus.DRAFT) {
			return true;
		}
		if (currVerrepository.existsBySubjectId(subject.getId())) {
			return true;
		}
		return false;
	}
	
	private void validate(CreateSubjectRequest dto) {
	}

}
