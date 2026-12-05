package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.CreateCurriculumVersionRequest;
import com.primus.catalog.entity.CurriculumVersion;
import com.primus.catalog.entity.CurriculumVersionStatus;
import com.primus.catalog.exception.AcademicException;
import com.primus.catalog.mapper.CurriculumVersionMapper;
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

    public CurriculumVersionServiceImpl(CurriculumVersionRepository repository, ProgramRepository programRepo,
			GradeRepository gradeRepo, SubjectRepository subjectRepo) {
        this.repository = repository;
        this.programRepo = programRepo;
		this.gradeRepo = gradeRepo;
		this.subjectRepo = subjectRepo;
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
    
    public CurriculumVersion createSyllabus(CreateCurriculumVersionRequest req) {
    	
    	validate(req);
    	CurriculumVersion syllabusFound = repository.findByProgramIdAndGradeIdAndSubjectIdAndVersionNo(req.programId(), req.gradeId(), req.subjectId(), req.versionNo());
    	log.info("Check syllabus already exists:"+syllabusFound);
    	if (syllabusFound != null) {
    		throw AcademicException.conflict(
            		String.format("A syllabus with same Program Id: %d, Grade Id: %d, Subject Id: %d, Version: %s already exists", 
            				req.programId(), req.gradeId(), req.subjectId(), req.versionNo())
            );
        }

        CurriculumVersion syllabus = CurriculumVersionMapper.mapToCurriculumVersion(req);
        CurriculumVersion savedSyllabus =  repository.save(syllabus);
        
        return savedSyllabus;
    }
    
    public CurriculumVersion updateSyllabus(UUID id, CreateCurriculumVersionRequest updatedCurrVerReq) {
    
    	validate(updatedCurrVerReq);
    	CurriculumVersion oldversion = findSyllabusById(id);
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

}
