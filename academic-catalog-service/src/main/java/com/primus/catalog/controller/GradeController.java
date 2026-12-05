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
import org.springframework.web.bind.annotation.RestController;

import com.primus.catalog.dto.CreateGradeRequest;
import com.primus.catalog.entity.Grade;
import com.primus.catalog.service.GradeService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/grades")
public class GradeController {
	
    private static final Logger log = LoggerFactory.getLogger(GradeController.class);
	private final GradeService gradeService;
	
	public GradeController(GradeService gradeService) {
		super();
		this.gradeService = gradeService;
	}

    @GetMapping
    public ResponseEntity<List<Grade>> getAllGrades() {
        List<Grade> grades = gradeService.getAllGrades();
        return ResponseEntity.ok(grades);
    }
    
	@GetMapping("/{id}")
	public ResponseEntity<Grade> getGradeById(@PathVariable("id") Long id) {
		Grade grade = gradeService.getGradeById(id);
		return ResponseEntity.ok(grade);
	}
   
	@PostMapping
	public ResponseEntity<Grade> createGrade(@Valid @RequestBody CreateGradeRequest req) {
		log.debug("Request data :[" + req + "]");
		Grade savedGrade = gradeService.createGrade(req);
		return new ResponseEntity<Grade>(savedGrade, HttpStatus.CREATED);

	}
	
	@PutMapping("/{id}")
	public ResponseEntity<Grade> updateGrade(@PathVariable Long id, @Valid @RequestBody CreateGradeRequest req) {
		Grade grade = gradeService.updateGrade(id, req);
        return ResponseEntity.ok(grade);
	}
	
	@PatchMapping("/{id}/activate")
	public ResponseEntity<Grade> activateGrade(@PathVariable Long id) {
	    return ResponseEntity.ok(gradeService.activateGrade(id));
	}
	
	@DeleteMapping("/{id}")
    public ResponseEntity<String> deleteGrade(@PathVariable("id") Long id) {
		gradeService.deleteGrade(id);
    	String responseMesssage = "Grade:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }

}
