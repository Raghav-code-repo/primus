package com.primus.catalog.controller;

import java.text.MessageFormat;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.primus.catalog.dto.SubjectDto;
import com.primus.catalog.service.SubjectService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/subjects")
public class SubjectController {
	
    private static final Logger log = LoggerFactory.getLogger(SubjectController.class);
	private final SubjectService subjectService;
	
	public SubjectController(SubjectService subjectService) {
		super();
		this.subjectService = subjectService;
	}
	
    @GetMapping
    public ResponseEntity<List<SubjectDto>> getAllSubjects() {
        List<SubjectDto> subjects = subjectService.getAllSubjects();
        return ResponseEntity.ok(subjects);
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<SubjectDto> getSubjectById(@PathVariable("id") Long id) {
    	SubjectDto subjectDto = subjectService.getSubjectById(id);
        return ResponseEntity.ok(subjectDto);
    }
	
	@PostMapping
	public ResponseEntity<SubjectDto> createSubject(@Valid @RequestBody SubjectDto dto){
		log.debug("Request data :["+dto+"]");
		SubjectDto savedSubject = subjectService.createSubject(dto);
		return new ResponseEntity<SubjectDto>(savedSubject, HttpStatus.CREATED);

	}
	
	@PutMapping("/{id}")
	public ResponseEntity<SubjectDto> updateSubject(@PathVariable Long id,@Valid @RequestBody SubjectDto dto) {
		SubjectDto subjectDto = subjectService.updateSubject(id, dto);
        return ResponseEntity.ok(subjectDto);
	}
    
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteSubject(@PathVariable("id") Long id) {
    	subjectService.deleteSubject(id);
    	String responseMesssage = "Subject:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<SubjectDto> findSubjectByName(@RequestParam("subjectName") String code) {
		SubjectDto subjectDto = subjectService.findSubjectByName(code);
		return ResponseEntity.ok(subjectDto);
	}

}
