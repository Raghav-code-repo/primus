package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.primus.catalog.dto.CreateCurriculumVersionRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.CurriculumSubtopic;
import com.primus.catalog.entity.CurriculumTopic;
import com.primus.catalog.entity.CurriculumVersion;
import com.primus.catalog.entity.CurriculumVersionStatus;
import com.primus.catalog.exception.AcademicException;
import com.primus.catalog.mapper.CurriculumVersionMapper;
import com.primus.catalog.repository.CurriculumSubtopicRepository;
import com.primus.catalog.repository.CurriculumTopicRepository;
import com.primus.catalog.repository.CurriculumVersionRepository;
import com.primus.catalog.repository.GradeRepository;
import com.primus.catalog.repository.ProgramRepository;
import com.primus.catalog.repository.SubjectRepository;
import com.primus.catalog.service.CurriculumVersionService;

@Service
public class CurriculumVersionServiceImpl implements CurriculumVersionService{
	
	
	private static final Logger log = LoggerFactory.getLogger(CurriculumVersionServiceImpl.class);
	private final CurriculumVersionRepository repository;
	private final ProgramRepository programRepo;
	private final SubjectRepository subjectRepo;
	private final GradeRepository gradeRepo;
	private final CurriculumTopicRepository curriculumTopicRepo;
	private final CurriculumSubtopicRepository curriculumSubtopicRepo;

    public CurriculumVersionServiceImpl(CurriculumVersionRepository repository, ProgramRepository programRepo,
			GradeRepository gradeRepo, SubjectRepository subjectRepo,
			CurriculumTopicRepository curriculumTopicRepo,
			CurriculumSubtopicRepository curriculumSubtopicRepo) {
        this.repository = repository;
        this.programRepo = programRepo;
		this.gradeRepo = gradeRepo;
		this.subjectRepo = subjectRepo;
        this.curriculumTopicRepo = curriculumTopicRepo;
        this.curriculumSubtopicRepo = curriculumSubtopicRepo;
    }
    
    @Override
	public List<CurriculumVersion> getAllSyllabus() {
    	List<CurriculumVersion> allSyllabus = repository.findAll();
        return allSyllabus;
	}
    
	public CurriculumVersion findSyllabusById(UUID id) {
		CurriculumVersion syllabus =  repository.findById(id).orElseThrow(() -> AcademicException.missing("Syllabus not found: " + id));
		return syllabus;
	}
    
    @Override
    @Transactional
    public CurriculumVersion createSyllabus(CreateCurriculumVersionRequest req) {
    	
    	validate(req);
    	if (req.status() != CurriculumVersionStatus.DRAFT) {
    		throw AcademicException.conflict("New curriculum versions must be created as DRAFT; use the publish action after mappings are active.");
    	}
    	CurriculumVersion syllabusFound = repository.findByProgramIdAndGradeIdAndSubjectIdAndVersionNo(req.programId(), req.gradeId(), req.subjectId(), req.versionNo());
    	log.info("Check syllabus already exists:"+syllabusFound);
    	if (syllabusFound != null) {
    		throw AcademicException.conflict(
            		String.format("A syllabus with same Program Id: %d, Grade Id: %d, Subject Id: %d, Version: %s already exists", 
            				req.programId(), req.gradeId(), req.subjectId(), req.versionNo())
            );
        }

        CurriculumVersion syllabus = CurriculumVersionMapper.mapToCurriculumVersion(req);
        syllabus.setStatus(CurriculumVersionStatus.DRAFT);
        CurriculumVersion savedSyllabus =  repository.save(syllabus);
        
        return savedSyllabus;
    }
    
    @Override
    @Transactional
    public CurriculumVersion updateSyllabus(UUID id, CreateCurriculumVersionRequest updatedCurrVerReq) {
    
    	validate(updatedCurrVerReq);
    	CurriculumVersion oldversion = findSyllabusById(id);
        if (oldversion.getStatus() == CurriculumVersionStatus.PUBLISHED) {
        	throw AcademicException.conflict("Cannot update a PUBLISHED curriculum version: " + id);
        }
        if (updatedCurrVerReq.status() != oldversion.getStatus()) {
        	throw AcademicException.conflict("Cannot change curriculum status with PUT; use the publish action.");
        }
        boolean syllabusIsInUse = isSyllabusInUse(oldversion);
        if (syllabusIsInUse) {
        	throw AcademicException.conflict(
                "A syllabus with same program, grade, subject and version already in use and can not be modified"
            );
        }
        
        if (repository.existsSyllabusByProgramIdAndGradeIdAndSubjectIdAndVersionNoAndIdNot(updatedCurrVerReq.programId(), updatedCurrVerReq.gradeId(),
        		updatedCurrVerReq.subjectId(), updatedCurrVerReq.versionNo(), id)) {
            throw AcademicException.conflict("A syllabus with same program, grade, subject and version is already registered.");
        }
        
        CurriculumVersion syllabus = CurriculumVersionMapper.copy(oldversion, updatedCurrVerReq);
        CurriculumVersion updatedSyllabus =  repository.save(syllabus);
        
        return updatedSyllabus;
    }
    
    private void validate(CreateCurriculumVersionRequest r) {
		if (r.programId() != null && !programRepo.existsById(r.programId()))
			throw AcademicException.missing("Unknown Program id: " + r.programId());
		if (r.gradeId() != null && !gradeRepo.existsById(r.gradeId()))
			throw AcademicException.missing("Unknown Grade id: " + r.gradeId());
		if (r.subjectId() != null && !subjectRepo.existsById(r.subjectId()))
			throw AcademicException.missing("Unknown Subject id: " + r.subjectId());
	}

	@Override
	public void deleteSyllabus(UUID id) {
		String responseMesssage = null;
		CurriculumVersion syllabus = findSyllabusById(id);
		if(isSyllabusInUse(syllabus)) {
			responseMesssage = "Syllabus:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, syllabus.getVersionName());
			log.info(responseMesssage);
			throw AcademicException.conflict(responseMesssage);
		}else {
			repository.deleteById(id);
			responseMesssage = "Syllabus:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, syllabus.getVersionName());
			log.info(responseMesssage);
		}
		
	}

	@Override
	public CurriculumVersion findSyllabusByProgramCodeAndGradeCodeAndSubjectCodeAndVersionNo(Long pId, Long gId, Long sId, String vNo) {
		CurriculumVersion syllabus = repository.findSyllabusByProgramIdAndGradeIdAndSubjectIdAndVersionNo(pId, gId, sId, vNo).orElseThrow(() -> AcademicException.missing("Syllabus does not exist with Program Id:" + pId+", Grade Id:"+gId+", Subject Id:"+sId+", Version No:"+vNo));
		return syllabus;
	}
	
	private boolean isSyllabusInUse(CurriculumVersion syllabus) {
		boolean isActive = false;
		if(syllabus.getStatus().name() !=  CurriculumVersionStatus.DRAFT.name()) {
			isActive = true;
		}
		return isActive;
	}

	@Override
	@Transactional
	public CurriculumVersion publishCurriculum(UUID id) {
		CurriculumVersion syllabus = findSyllabusById(id);
		if (syllabus.getStatus() == CurriculumVersionStatus.PUBLISHED) {
			throw AcademicException.conflict("Curriculum is already published: " + id);
		}
		if (syllabus.getStatus() == CurriculumVersionStatus.ARCHIVED) {
			throw AcademicException.conflict("Cannot publish an archived curriculum: " + id);
		}

		List<CurriculumTopic> topics = curriculumTopicRepo.findByCurriculumVersionId(id);
		if (topics.isEmpty()) {
			throw AcademicException.conflict("Cannot publish curriculum " + id + ": it has no topic mappings.");
		}

		List<CurriculumSubtopic> subtopics = topics.stream()
			.flatMap(topic -> curriculumSubtopicRepo.findByCurriculumTopicId(topic.getId()).stream())
			.toList();
		if (subtopics.isEmpty()) {
			throw AcademicException.conflict("Cannot publish curriculum " + id + ": it has no subtopic mappings.");
		}

		List<CurriculumTopic> inactiveTopics = topics.stream()
			.filter(topic -> topic.getStatus() != CatalogStatus.ACTIVE)
			.toList();
		if (!inactiveTopics.isEmpty()) {
			throw AcademicException.conflict("Cannot publish curriculum " + id + ": "
				+ inactiveTopics.size() + " topic mapping(s) are not ACTIVE.");
		}

		java.util.Map<UUID, CurriculumTopic> topicsById = topics.stream()
			.collect(java.util.stream.Collectors.toMap(CurriculumTopic::getId, topic -> topic));
		List<CurriculumSubtopic> inactiveSubtopics = subtopics.stream()
			.filter(subtopic -> {
				CurriculumTopic parent = topicsById.get(subtopic.getCurriculumTopicId());
				return parent == null || parent.getStatus() != CatalogStatus.ACTIVE
					|| subtopic.getStatus() != CatalogStatus.ACTIVE;
			})
			.toList();
		if (!inactiveSubtopics.isEmpty()) {
			throw AcademicException.conflict("Cannot publish curriculum " + id + ": "
				+ inactiveSubtopics.size() + " subtopic mapping(s) are not ACTIVE or belong to an inactive topic.");
		}

		syllabus.setStatus(CurriculumVersionStatus.PUBLISHED);
		CurriculumVersion published = repository.save(syllabus);
		log.info("Published curriculum: id={}", published.getId());
		return published;
	}

}
