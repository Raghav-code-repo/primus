package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.GradeDto;
import com.primus.catalog.entity.Grade;
import com.primus.catalog.exception.GradeInUseException;
import com.primus.catalog.exception.ResourceNotFoundException;
import com.primus.catalog.mapper.GradeMapper;
import com.primus.catalog.repository.GradeRepository;
import com.primus.catalog.service.GradeService;


@Service
public class GradeServiceImpl implements GradeService {

	private static final Logger log = LoggerFactory.getLogger(ProgramServiceImpl.class);
	private final GradeRepository gradeRepository;
	
	public GradeServiceImpl(GradeRepository gradeRepository) {
		super();
		this.gradeRepository = gradeRepository;
	}
	
	@Override
	public List<GradeDto> getAllGrades() {
		List<Grade> grades = gradeRepository.findAll();
        return grades.stream()
                .map(GradeMapper::mapToGradeDto)
                .collect(Collectors.toList());
	}
	
	@Override
	public GradeDto getGradeById(Long id) {
		Grade grade = gradeRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Grade does not exist with id: " + id));
        return GradeMapper.mapToGradeDto(grade);
	}
	
	@Override
	public GradeDto createGrade(GradeDto dto) {
		validate(dto);
		Grade grade = GradeMapper.mapToGrade(dto);
		Grade savedGrade = gradeRepository.save(grade);
		return GradeMapper.mapToGradeDto(savedGrade);
	}

	@Override
	public GradeDto updateGrade(Long id, GradeDto updatedGradeDto) {
//		write validation logic to check if grade to be udpated already exist or any other business logic here
		validate(updatedGradeDto);
		GradeDto oldGradeDto = getGradeById(id);
		if(isGradeInUse(oldGradeDto))
			throw new GradeInUseException("Grade can not be updated because it is in use currently:" + oldGradeDto.gradeNumber());
		Grade updatedGrade = GradeMapper.copy(oldGradeDto, updatedGradeDto);
		updatedGrade = gradeRepository.save(updatedGrade);
		return GradeMapper.mapToGradeDto(updatedGrade);
	}

	@Override
	public void deleteGrade(Long id) {
		String responseMesssage = null;
		GradeDto gradeDto = getGradeById(id);
		if(isGradeInUse(gradeDto)) {
			responseMesssage = "Grade:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, gradeDto.gradeNumber());
			log.info(responseMesssage);
			throw new GradeInUseException(responseMesssage);
		}else {
			gradeRepository.deleteById(id);
			responseMesssage = "Grade:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, gradeDto.gradeNumber());
			log.info(responseMesssage);
		}
	}
	
	private boolean isGradeInUse(GradeDto gradeDto) {
		boolean isActive = false;
		if(gradeDto.active()) {
			isActive = true;
		}
		return isActive;
	}

	private void validate(GradeDto dto) {
	}



}
