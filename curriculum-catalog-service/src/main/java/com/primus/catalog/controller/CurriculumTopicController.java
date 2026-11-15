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

import com.primus.catalog.dto.CurriculumTopicDto;
import com.primus.catalog.service.CurriculumTopicService;


import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/curriculum-topics")
public class CurriculumTopicController {
	
	
	private static final Logger log = LoggerFactory.getLogger(CurriculumTopicController.class);
	private final CurriculumTopicService topicService;
	
	public CurriculumTopicController(CurriculumTopicService topicService) {
        this.topicService = topicService;
    }
	
	@GetMapping
	public ResponseEntity<List<CurriculumTopicDto>> getAllCurriculumTopics() {
		List<CurriculumTopicDto> allCurriculumTopics = topicService.getAllCurriculumTopics();
		return ResponseEntity.ok(allCurriculumTopics);
	}
	
	@GetMapping("/{id}")
    public ResponseEntity<CurriculumTopicDto> getCurriculumTopicById(@PathVariable UUID id) {
		CurriculumTopicDto curriculumTopic = topicService.getCurriculumTopicById(id);
        return ResponseEntity.ok(curriculumTopic);
    }
        
    @PostMapping
    public ResponseEntity<CurriculumTopicDto> createCurriculumTopic(@Valid @RequestBody CurriculumTopicDto dto) {
    	log.debug("Request data :[" + dto + "]");
    	CurriculumTopicDto savedCurriculumTopic = topicService.createCurriculumTopic(dto);
    	return new ResponseEntity<CurriculumTopicDto>(savedCurriculumTopic, HttpStatus.CREATED);
    }
    
	@PutMapping("/{id}")
	public CurriculumTopicDto updateCurriculumTopic(@PathVariable UUID id, @Valid @RequestBody CurriculumTopicDto dto) {
		return topicService.updateCurriculumTopic(id, dto);
	}
	
	@DeleteMapping("/{id}")
    public ResponseEntity<String> deleteCurriculumTopic(@PathVariable("id") UUID id) {
		topicService.deleteCurriculumTopic(id);
    	String responseMesssage = "Curriculum Topic:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<List<CurriculumTopicDto>> findCurriculumTopicByCurriculumVersionId(@RequestParam("curriculumVersionId") UUID versionId) {
		List<CurriculumTopicDto> allCurriculumTopicsByVersion = topicService.findCurriculumTopicByCurriculumVersionId(versionId);
		return ResponseEntity.ok(allCurriculumTopicsByVersion);
	}



}
