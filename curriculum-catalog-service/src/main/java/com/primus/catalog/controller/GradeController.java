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
import org.springframework.web.bind.annotation.RestController;

import com.primus.catalog.dto.GradeDto;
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
    public ResponseEntity<List<GradeDto>> getAllGrades() {
        List<GradeDto> grades = gradeService.getAllGrades();
        return ResponseEntity.ok(grades);
    }
    
	@GetMapping("/{id}")
	public ResponseEntity<GradeDto> getGradeById(@PathVariable("id") Long id) {
		GradeDto gradeDto = gradeService.getGradeById(id);
		return ResponseEntity.ok(gradeDto);
	}
   
	@PostMapping
	public ResponseEntity<GradeDto> createGrade(@Valid @RequestBody GradeDto dto) {
		log.debug("Request data :[" + dto + "]");
		GradeDto savedGrade = gradeService.createGrade(dto);
		return new ResponseEntity<GradeDto>(savedGrade, HttpStatus.CREATED);

	}
	
	@PutMapping("/{id}")
	public ResponseEntity<GradeDto> updateGrade(@PathVariable Long id, @Valid @RequestBody GradeDto dto) {
		GradeDto gradeDto = gradeService.updateGrade(id, dto);
        return ResponseEntity.ok(gradeDto);
	}
	
	@DeleteMapping("/{id}")
    public ResponseEntity<String> deleteGrade(@PathVariable("id") Long id) {
		gradeService.deleteGrade(id);
    	String responseMesssage = "Grade:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }

}
