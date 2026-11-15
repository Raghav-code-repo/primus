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

import com.primus.catalog.dto.SubtopicDto;
import com.primus.catalog.service.SubtopicService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/subtopics")
public class SubtopicController {

    private static final Logger log = LoggerFactory.getLogger(SubtopicController.class);
	private final SubtopicService subtopicService;
	
	public SubtopicController(SubtopicService subtopicService) {
		super();
		this.subtopicService = subtopicService;
	}
	
	@GetMapping
	public ResponseEntity<List<SubtopicDto>> getAllSubtopics() {
		List<SubtopicDto> subtopics = subtopicService.getAllSubtopics();
		return ResponseEntity.ok(subtopics);
	}

	@GetMapping("/{id}")
	public ResponseEntity<SubtopicDto> getSubtopicById(@PathVariable("id") Long id) {
		SubtopicDto subtopicDto = subtopicService.getSubtopicById(id);
		return ResponseEntity.ok(subtopicDto);
	}

	@PostMapping
	public ResponseEntity<SubtopicDto> createSubtopic(@Valid @RequestBody SubtopicDto dto) {
		log.debug("Request data :[" + dto + "]");
		SubtopicDto savedSubTopic = subtopicService.createSubtopic(dto);
		return new ResponseEntity<SubtopicDto>(savedSubTopic, HttpStatus.CREATED);

	}
	
	@PutMapping("/{id}")
	public ResponseEntity<SubtopicDto> updateSubtopic(@PathVariable Long id,@Valid @RequestBody SubtopicDto dto) {
		SubtopicDto subtopicDto = subtopicService.updateSubtopic(id, dto);
        return ResponseEntity.ok(subtopicDto);
	}
    
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteSubtopic(@PathVariable("id") Long id) {
    	subtopicService.deleteSubtopic(id);
    	String responseMesssage = "Subtopic:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<SubtopicDto> findSubtopicByCode(@RequestParam("subtopicCode") String code) {
		SubtopicDto subtopicDto = subtopicService.findSubtopicByCode(code);
		return ResponseEntity.ok(subtopicDto);
	}
}
