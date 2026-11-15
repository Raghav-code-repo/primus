package com.primus.catalog.controller;

import com.primus.catalog.dto.CurriculumVersionDto;
import com.primus.catalog.service.CurriculumVersionService;

import jakarta.validation.Valid;

import java.text.MessageFormat;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/curriculums")
public class CurriculumController {
	
	private static final Logger log = LoggerFactory.getLogger(CurriculumController.class);
	private final CurriculumVersionService syllabusService;
	
	public CurriculumController(CurriculumVersionService syllabusService) {
        this.syllabusService = syllabusService;
    }
	
	@GetMapping
	public ResponseEntity<List<CurriculumVersionDto>> getAllSyllabus() {
		List<CurriculumVersionDto> allSyllabus = syllabusService.getAllSyllabus();
		return ResponseEntity.ok(allSyllabus);
	}
	
	@GetMapping("/{id}")
    public ResponseEntity<CurriculumVersionDto> findSyllabusById(@PathVariable UUID id) {
		CurriculumVersionDto syllabus = syllabusService.findSyllabusById(id);
        return ResponseEntity.ok(syllabus);
    }
        
    @PostMapping
    public ResponseEntity<CurriculumVersionDto> createSyllabus(@Valid @RequestBody CurriculumVersionDto dto) {
    	log.info("Calling post method of controller");
    	CurriculumVersionDto savedSyllabus = syllabusService.createSyllabus(dto);
    	return new ResponseEntity<CurriculumVersionDto>(savedSyllabus, HttpStatus.CREATED);
    }
    
	@PutMapping("/{id}")
	public CurriculumVersionDto updateSyllabus(@PathVariable UUID id, @Valid @RequestBody CurriculumVersionDto dto) {
		return syllabusService.updateSyllabus(id, dto);
	}
	
	@DeleteMapping("/{id}")
    public ResponseEntity<String> deleteSyllabus(@PathVariable("id") UUID id) {
		syllabusService.deleteSyllabus(id);
    	String responseMesssage = "Syllabus:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<CurriculumVersionDto> findSyllabusByProgramIdAndGradeIdAndSubjectIdAndVersionNo(@RequestParam("programId") Long programId,
			@RequestParam("gradeId") Long gradeId, @RequestParam("subjectId") Long subjectId, @RequestParam("vesionNo") Integer vesionNo) {
		CurriculumVersionDto syllabusDto = syllabusService.findSyllabusByProgramIdAndGradeIdAndSubjectIdAndVersionNo(programId, gradeId, subjectId, vesionNo);
		return ResponseEntity.ok(syllabusDto);
	}


}
