package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.CurriculumVersionDto;
import com.primus.catalog.entity.CurriculumVersion;
import com.primus.catalog.entity.CurriculumVersionStatus;
import com.primus.catalog.exception.ResourceNotFoundException;
import com.primus.catalog.exception.TopicInUseException;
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
	public List<CurriculumVersionDto> getAllSyllabus() {
    	List<CurriculumVersion> allSyllabus = repository.findAll();
        return allSyllabus.stream()
                .map(CurriculumVersionMapper::mapToCurriculumVersionDto)
                .collect(Collectors.toList());
	}
    
	public CurriculumVersionDto findSyllabusById(UUID id) {
		CurriculumVersion syllabus =  repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Syllabus not found: " + id));
		return CurriculumVersionMapper.mapToCurriculumVersionDto(syllabus);
	}
    
    public CurriculumVersionDto createSyllabus(CurriculumVersionDto dto) {
    	
    	validate(dto);
    	CurriculumVersion syllabusFound = repository.findByProgramIdAndGradeIdAndSubjectIdAndVersionNo(dto.programId(), dto.gradeId(), dto.subjectId(), dto.versionNo());
    	log.info("Check sylabbus already exists:"+syllabusFound);
    	if (syllabusFound != null) {
            throw new IllegalArgumentException(
            		String.format("A syllabus with same Program ID: %d, Grade ID: %d, Subject ID: %d, Version: %s already exists", 
            				dto.programId(), dto.gradeId(), dto.subjectId(), dto.versionNo())
            );
        }

        CurriculumVersion syllabus = CurriculumVersionMapper.mapToCurriculumVersion(dto);
        CurriculumVersion savedSyllabus =  repository.save(syllabus);
        
        return CurriculumVersionMapper.mapToCurriculumVersionDto(savedSyllabus);
    }
    
    public CurriculumVersionDto updateSyllabus(UUID id, CurriculumVersionDto updatedSyllabusDto) {
    
    	validate(updatedSyllabusDto);
    	CurriculumVersionDto oldProgramDto = findSyllabusById(id);
        boolean syllabusIsInUse = isSyllabusInUse(oldProgramDto);
        if (syllabusIsInUse) {
            throw new IllegalArgumentException(
                "A syllabus with same program, grade, subject and version already in use and can not be modified"
            );
        }
        
        CurriculumVersion syllabus = CurriculumVersionMapper.copy(oldProgramDto, updatedSyllabusDto);
        CurriculumVersion updatedSyllabus =  repository.save(syllabus);
        
        return CurriculumVersionMapper.mapToCurriculumVersionDto(updatedSyllabus);
    }
    
    private void validate(CurriculumVersionDto r) {
		if (r.programId() != null && !programRepo.existsById(r.programId()))
			throw new IllegalArgumentException("Unknown Program id: " + r.programId());
		if (r.gradeId() != null && !gradeRepo.existsById(r.gradeId()))
			throw new IllegalArgumentException("Unknown Grade id: " + r.gradeId());
		if (r.subjectId() != null && !subjectRepo.existsById(r.subjectId()))
			throw new IllegalArgumentException("Unknown Subject id: " + r.subjectId());
	}

	@Override
	public void deleteSyllabus(UUID id) {
		String responseMesssage = null;
		CurriculumVersionDto syllabusDto = findSyllabusById(id);
		if(isSyllabusInUse(syllabusDto)) {
			responseMesssage = "Syllabus:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, syllabusDto.id());
			log.info(responseMesssage);
			throw new TopicInUseException(responseMesssage);
		}else {
			repository.deleteById(id);
			responseMesssage = "Topic:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, syllabusDto.id());
			log.info(responseMesssage);
		}
		
	}

	@Override
	public CurriculumVersionDto findSyllabusByProgramIdAndGradeIdAndSubjectIdAndVersionNo(Long pId, Long gId, Long sId, Integer vNo) {
		CurriculumVersion syllabus = repository.findSyllabusByProgramIdAndGradeIdAndSubjectIdAndVersionNo(pId, gId, sId, vNo).orElseThrow(() -> new ResourceNotFoundException("Sullabus does not exist with Progradm Id:" + pId+", Grade Id:"+gId+", Subject Id:"+sId+", vNo:"+vNo));
		return CurriculumVersionMapper.mapToCurriculumVersionDto(syllabus);
	}
	
	private boolean isSyllabusInUse(CurriculumVersionDto syllabusDto) {
		log.info("Check status of Dto:"+syllabusDto.status().name());
		boolean isActive = false;
		if(CurriculumVersionStatus.PUBLISHED.name().equalsIgnoreCase(syllabusDto.status().name())) {
			isActive = true;
		}
		return isActive;
	}

}
