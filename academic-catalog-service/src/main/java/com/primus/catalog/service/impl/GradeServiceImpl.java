package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.CreateGradeRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.Grade;
import com.primus.catalog.entity.GradeStage;
import com.primus.catalog.exception.AcademicException;
import com.primus.catalog.mapper.GradeMapper;
import com.primus.catalog.repository.CurriculumVersionRepository;
import com.primus.catalog.repository.GradeRepository;
import com.primus.catalog.service.GradeService;


@Service
public class GradeServiceImpl implements GradeService {

	private static final Logger log = LoggerFactory.getLogger(GradeServiceImpl.class);
	private final GradeRepository gradeRepository;
	private final CurriculumVersionRepository currVerrepository;
	
	public GradeServiceImpl(GradeRepository gradeRepository, CurriculumVersionRepository currVerrepository) {
		super();
		this.gradeRepository = gradeRepository;
		this.currVerrepository = currVerrepository;
	}
	
	@Override
	public List<Grade> getAllGrades() {
		List<Grade> grades = gradeRepository.findAll();
        return grades;
	}
	
	@Override
	public Grade getGradeById(Long id) {
		Grade grade = gradeRepository.findById(id).orElseThrow(() -> AcademicException.missing("Grade does not exist with id: " + id));
        return grade;
	}
	
	@Override
	public Grade createGrade(CreateGradeRequest dto) {
		validate(dto);
		
	    GradeStage stage = GradeStage.fromRank(dto.gradeNumber());
	    String generatedCode = String.format("GRD-%s-%02d", stage.getCode(), dto.gradeNumber());
	    if (gradeRepository.existsByGradeCode(generatedCode)) {
	        throw AcademicException.conflict("Grade code '" + generatedCode + "' already exists.");
	    }
		Grade grade = GradeMapper.mapToGrade(dto);
		grade.setGradeCode(generatedCode);
		Grade savedGrade = gradeRepository.save(grade);
		return savedGrade;
	}

	@Override
	public Grade updateGrade(Long id, CreateGradeRequest updatedGradeReq) {
//		write validation logic to check if grade to be udpated already exist or any other business logic here
		
		Grade oldGrade = getGradeById(id);
		GradeStage targetStage = (updatedGradeReq.gradeStage() != null)? updatedGradeReq.gradeStage(): GradeStage.fromRank(updatedGradeReq.gradeNumber());
		boolean structuralChangeRequested = !oldGrade.getGradeNumber().equals(updatedGradeReq.gradeNumber()) || 
											oldGrade.getGradeStage() != targetStage;
		
		
		if (structuralChangeRequested) {
			// 1. Block structural edits if Grade is already ACTIVE or ARCHIVED
	        if (oldGrade.getStatus() != CatalogStatus.DRAFT) {
	            throw AcademicException.conflict("Cannot modify gradeNumber, or gradeStage once Grade status is " + oldGrade.getStatus() + ".");
	        }
	        
	        // 2. Block structural edits if any Curriculum already references this Grade
	        if (currVerrepository.existsByGradeId(oldGrade.getId())) {
	        	throw AcademicException.conflict("Cannot modify gradeNumber or gradeStage because curriculum version is already mapped to this Grade.");
	        }
	        
	     // 3. Enforce uniqueness excluding current record
	        if (gradeRepository.existsByGradeNumberAndIdNot(updatedGradeReq.gradeNumber(), id)) {
	        	throw AcademicException.conflict("Grade number " + updatedGradeReq.gradeNumber() + " is already assigned to another grade.");
	        }
	        
	        String regeneratedCode = String.format("GRD-%s-%02d", targetStage.getCode(), updatedGradeReq.gradeNumber());
	        if (gradeRepository.existsByGradeCodeAndIdNot(regeneratedCode, id)) {
	        	throw AcademicException.conflict("Grade code '" + regeneratedCode + "' is already in use.");
	        }

	        oldGrade.setGradeNumber(updatedGradeReq.gradeNumber());
	        
	        oldGrade.setGradeStage(targetStage);
	        oldGrade.setGradeCode(regeneratedCode);
		}
		
		// Cosmetic displayName update is permitted in both DRAFT and ACTIVE states
		oldGrade.setGradeName(updatedGradeReq.gradeName().trim());
		Grade updatedGrade = gradeRepository.save(oldGrade);
		return updatedGrade;
	}

	@Override
	public void deleteGrade(Long id) {
		String responseMesssage = null;
		Grade grade = getGradeById(id);
		if(isGradeInUse(grade)) {
			responseMesssage = "Grade:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, grade.getGradeNumber());
			log.info(responseMesssage);
			throw AcademicException.conflict(responseMesssage);
		}else {
			gradeRepository.deleteById(id);
			responseMesssage = "Grade:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, grade.getGradeNumber());
			log.info(responseMesssage);
		}
	}
	
	public Grade activateGrade(Long gradeId) {
	    Grade grade = gradeRepository.findById(gradeId).orElseThrow(() -> AcademicException.missing("Grade not found: " + gradeId));

	    if (grade.getStatus() != CatalogStatus.DRAFT) {
	    	throw AcademicException.conflict("Only DRAFT grades can be activated.");
	    }

	    grade.setStatus(CatalogStatus.ACTIVE);
	    return gradeRepository.save(grade);
	}
	
	private boolean isGradeInUse(Grade grade) {
		if (grade.getStatus() != CatalogStatus.DRAFT) {
			return true;
		}
		if (currVerrepository.existsByGradeId(grade.getId())) {
			return true;
		}
		return false;
	}

	private void validate(CreateGradeRequest dto) {
		 if (gradeRepository.existsByGradeNumber(dto.gradeNumber())) {
		        throw AcademicException.conflict("Grade number " + dto.gradeNumber() + " already exists.");
		    }
		
	}



}
