package com.primus.catalog.controller;

import java.text.MessageFormat;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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

import com.primus.catalog.dto.CurriculumSubtopicRequest;
import com.primus.catalog.entity.CurriculumSubtopic;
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
	public ResponseEntity<Page<CurriculumSubtopic>> getAllCurriculumSubtopics(Pageable pageable) {
		Page<CurriculumSubtopic> allCurriculumSubtopics = subtopicService.getAllCurriculumSubtopics(pageable);
		return ResponseEntity.ok(allCurriculumSubtopics);
	}
	
	@GetMapping("/{id}")
    public ResponseEntity<CurriculumSubtopic> getCurriculumSubtopicById(@PathVariable UUID id) {
		CurriculumSubtopic curriculumSubtopic = subtopicService.getCurriculumSubtopicById(id);
        return ResponseEntity.ok(curriculumSubtopic);
    }
        
    @PostMapping
    public ResponseEntity<CurriculumSubtopic> createCurriculumSubtopic(@Valid @RequestBody CurriculumSubtopicRequest req) {
    	log.debug("Request data :[" + req + "]");
    	CurriculumSubtopic savedCurriculumTopic = subtopicService.createCurriculumSubtopic(req);
    	return new ResponseEntity<CurriculumSubtopic>(savedCurriculumTopic, HttpStatus.CREATED);
    }
    
	@PutMapping("/{id}")
	public CurriculumSubtopic updateCurriculumSubtopic(@PathVariable UUID id, @Valid @RequestBody CurriculumSubtopicRequest req) {
		return subtopicService.updateCurriculumSubtopic(id, req);
	}
	
	@DeleteMapping("/{id}")
    public ResponseEntity<String> deleteCurriculumSubtopic(@PathVariable("id") UUID id) {
		subtopicService.deleteCurriculumSubtopic(id);
    	String responseMesssage = "Curriculum Subtopic:{0}, deleted successfully.";
    	responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<Page<CurriculumSubtopic>> findCurriculumSubtopicByCurriculumTopicId(@RequestParam("curriculumTopicId") UUID topicId, Pageable pageable) {
		Page<CurriculumSubtopic> allCurriculumSubtopicsByTopic = subtopicService.findCurriculumSubtopicByCurriculumTopicId(topicId, pageable);
		return ResponseEntity.ok(allCurriculumSubtopicsByTopic);
	}

	@PatchMapping("/{id}/activate")
	public ResponseEntity<CurriculumSubtopic> activateCurriculumSubtopic(@PathVariable UUID id) {
		CurriculumSubtopic activated = subtopicService.activateCurriculumSubtopic(id);
		return ResponseEntity.ok(activated);
	}

}
