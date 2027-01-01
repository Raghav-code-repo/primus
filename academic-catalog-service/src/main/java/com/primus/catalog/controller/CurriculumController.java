package com.primus.catalog.controller;

import com.primus.catalog.dto.CreateCurriculumVersionRequest;
import com.primus.catalog.entity.CurriculumVersion;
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
	public ResponseEntity<List<CurriculumVersion>> getAllSyllabus() {
		List<CurriculumVersion> allSyllabus = syllabusService.getAllSyllabus();
		return ResponseEntity.ok(allSyllabus);
	}
	
	@GetMapping("/{id}")
    public ResponseEntity<CurriculumVersion> findSyllabusById(@PathVariable UUID id) {
		CurriculumVersion syllabus = syllabusService.findSyllabusById(id);
        return ResponseEntity.ok(syllabus);
    }
        
    @PostMapping
    public ResponseEntity<CurriculumVersion> createSyllabus(@Valid @RequestBody CreateCurriculumVersionRequest req) {
    	log.info("Calling post method of controller");
    	CurriculumVersion savedSyllabus = syllabusService.createSyllabus(req);
    	return new ResponseEntity<CurriculumVersion>(savedSyllabus, HttpStatus.CREATED);
    }
    
	@PutMapping("/{id}")
	public CurriculumVersion updateSyllabus(@PathVariable UUID id, @Valid @RequestBody CreateCurriculumVersionRequest req) {
		return syllabusService.updateSyllabus(id, req);
	}
	
	@DeleteMapping("/{id}")
    public ResponseEntity<String> deleteSyllabus(@PathVariable("id") UUID id) {
		syllabusService.deleteSyllabus(id);
    	String responseMesssage = "Syllabus:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<CurriculumVersion> findSyllabusByProgramCodeAndGradeCodeAndSubjectCodeAndVersionNo(@RequestParam("programId") Long programId,
			@RequestParam("gradeId") Long gradeId, @RequestParam("subjectId") Long subjectId, @RequestParam("versionNo") String vesionNo) {
		CurriculumVersion syllabusDto = syllabusService.findSyllabusByProgramCodeAndGradeCodeAndSubjectCodeAndVersionNo(programId, gradeId, subjectId, vesionNo);
		return ResponseEntity.ok(syllabusDto);
	}

	@PatchMapping("/{id}/publish")
	public ResponseEntity<CurriculumVersion> publishCurriculum(@PathVariable UUID id) {
		CurriculumVersion published = syllabusService.publishCurriculum(id);
		return ResponseEntity.ok(published);
	}

}
