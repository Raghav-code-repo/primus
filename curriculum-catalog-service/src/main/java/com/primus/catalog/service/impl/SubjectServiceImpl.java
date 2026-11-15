package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.SubjectDto;
import com.primus.catalog.entity.Subject;
import com.primus.catalog.exception.ResourceNotFoundException;
import com.primus.catalog.exception.SubjectInUseException;
import com.primus.catalog.mapper.SubjectMapper;
import com.primus.catalog.repository.SubjectRepository;
import com.primus.catalog.service.SubjectService;

@Service
public class SubjectServiceImpl implements SubjectService {

	private static final Logger log = LoggerFactory.getLogger(ProgramServiceImpl.class);
	private final SubjectRepository subjectRepository;

	public SubjectServiceImpl(SubjectRepository subjectRepository) {
		super();
		this.subjectRepository = subjectRepository;
	}

	@Override
	public List<SubjectDto> getAllSubjects() {
		List<Subject> subjects = subjectRepository.findAll();
		return subjects.stream().map(SubjectMapper::mapToSubjectDto).collect(Collectors.toList());
	}

	@Override
	public SubjectDto getSubjectById(Long id) {
		Subject subject = subjectRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Subject does not exist with id: " + id));
		return SubjectMapper.mapToSubjectDto(subject);
	}

	@Override
	public SubjectDto createSubject(SubjectDto dto) {
		validate(dto);
		Subject subject = SubjectMapper.mapToSubject(dto);
		Subject savedSubject = subjectRepository.save(subject);
		return SubjectMapper.mapToSubjectDto(savedSubject);
	}

	@Override
	public SubjectDto updateSubject(Long id, SubjectDto updatedSubjectDto) {
//		write validation logic to check if subject to be udpated already exist or any other business logic here
		validate(updatedSubjectDto);
		SubjectDto oldSubjectDto = getSubjectById(id);
		if(isSubjectInUse(oldSubjectDto))
			throw new SubjectInUseException("Subject can not be updated because it is in use currently:" + id);
		Subject updatedSubject = SubjectMapper.copy(oldSubjectDto, updatedSubjectDto);
		updatedSubject = subjectRepository.save(updatedSubject);
		return SubjectMapper.mapToSubjectDto(updatedSubject);
	}

	@Override
	public void deleteSubject(Long id) {
		String responseMesssage = null;
		SubjectDto subjectDto = getSubjectById(id);
		if(isSubjectInUse(subjectDto)) {
			responseMesssage = "Subject:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, subjectDto.subjectCode());
			log.info(responseMesssage);
			throw new SubjectInUseException(responseMesssage);
		}else {
			subjectRepository.deleteById(id);
			responseMesssage = "Subject:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, subjectDto.subjectCode());
			log.info(responseMesssage);
		}
		
	}

	@Override
	public SubjectDto findSubjectByName(String code) {
		Subject subject = subjectRepository.findSubjectBySubjectCode(code).orElseThrow(() -> new ResourceNotFoundException("Subject does not exist with name: " + code));
		return SubjectMapper.mapToSubjectDto(subject);
	}
	
	private boolean isSubjectInUse(SubjectDto subjectDto) {
		boolean isActive = false;
		if(subjectDto.active()) {
			isActive = true;
		}
		return isActive;
	}
	
	private void validate(SubjectDto dto) {
	}

}
