package com.primus.catalog.controller;

import java.text.MessageFormat;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.primus.catalog.dto.CreateSubjectRequest;
import com.primus.catalog.entity.Subject;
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
    public ResponseEntity<List<Subject>> getAllSubjects() {
        List<Subject> subjects = subjectService.getAllSubjects();
        return ResponseEntity.ok(subjects);
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<Subject> getSubjectById(@PathVariable("id") Long id) {
    	Subject subject = subjectService.getSubjectById(id);
        return ResponseEntity.ok(subject);
    }
	
	@PostMapping
	public ResponseEntity<Subject> createSubject(@Valid @RequestBody CreateSubjectRequest req){
		log.debug("Request data :["+req+"]");
		Subject savedSubject = subjectService.createSubject(req);
		return new ResponseEntity<Subject>(savedSubject, HttpStatus.CREATED);

	}
	
	@PutMapping("/{id}")
	public ResponseEntity<Subject> updateSubject(@PathVariable Long id,@Valid @RequestBody CreateSubjectRequest req) {
		Subject subjectDto = subjectService.updateSubject(id, req);
        return ResponseEntity.ok(subjectDto);
	}
	
	@PatchMapping("/{id}/activate")
    public ResponseEntity<Subject> activateSubject(@PathVariable Long id) {
        return ResponseEntity.ok(subjectService.activateSubject(id));
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteSubject(@PathVariable("id") Long id) {
    	subjectService.deleteSubject(id);
    	String responseMesssage = "Subject:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<Subject> findSubjectBySubjectName(@RequestParam("subjectName") String name) {
		Subject subject = subjectService.findSubjectBySubjectName(name);
		return ResponseEntity.ok(subject);
	}

}
