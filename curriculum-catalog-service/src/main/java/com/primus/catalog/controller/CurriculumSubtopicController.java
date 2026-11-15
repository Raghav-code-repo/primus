package com.primus.catalog.controller;

import java.text.MessageFormat;
import java.util.List;
import java.util.UUID;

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

import com.primus.catalog.dto.CurriculumSubtopicDto;
import com.primus.catalog.service.CurriculumSubtopicService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/curriculum-subtopics")
public class CurriculumSubtopicController {

	
	
	private static final Logger log = LoggerFactory.getLogger(CurriculumSubtopicController.class);
	private final CurriculumSubtopicService subtopicService;
	
	public CurriculumSubtopicController(CurriculumSubtopicService subtopicService) {
        this.subtopicService = subtopicService;
    }
	
	@GetMapping
	public ResponseEntity<List<CurriculumSubtopicDto>> getAllCurriculumSubtopics() {
		List<CurriculumSubtopicDto> allCurriculumSubtopics = subtopicService.getAllCurriculumSubtopics();
		return ResponseEntity.ok(allCurriculumSubtopics);
	}
	
	@GetMapping("/{id}")
    public ResponseEntity<CurriculumSubtopicDto> getCurriculumSubtopicById(@PathVariable UUID id) {
		CurriculumSubtopicDto curriculumSubtopic = subtopicService.getCurriculumSubtopicById(id);
        return ResponseEntity.ok(curriculumSubtopic);
    }
        
    @PostMapping
    public ResponseEntity<CurriculumSubtopicDto> createCurriculumSubtopic(@Valid @RequestBody CurriculumSubtopicDto dto) {
    	log.debug("Request data :[" + dto + "]");
    	CurriculumSubtopicDto savedCurriculumTopic = subtopicService.createCurriculumSubtopic(dto);
    	return new ResponseEntity<CurriculumSubtopicDto>(savedCurriculumTopic, HttpStatus.CREATED);
    }
    
	@PutMapping("/{id}")
	public CurriculumSubtopicDto updateCurriculumSubtopic(@PathVariable UUID id, @Valid @RequestBody CurriculumSubtopicDto dto) {
		return subtopicService.updateCurriculumSubtopic(id, dto);
	}
	
	@DeleteMapping("/{id}")
    public ResponseEntity<String> deleteCurriculumSubtopic(@PathVariable("id") UUID id) {
		subtopicService.deleteCurriculumSubtopic(id);
    	String responseMesssage = "Curriculum Topic:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<List<CurriculumSubtopicDto>> findCurriculumSubtopicByCurriculumTopicId(@RequestParam("curriculumTopicId") UUID topicId) {
		List<CurriculumSubtopicDto> allCurriculumSubtopicsByTopic = subtopicService.findCurriculumSubtopicByCurriculumTopicId(topicId);
		return ResponseEntity.ok(allCurriculumSubtopicsByTopic);
	}

}
