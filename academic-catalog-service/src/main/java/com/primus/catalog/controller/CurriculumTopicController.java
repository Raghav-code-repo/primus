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

import com.primus.catalog.dto.CurriculumTopicRequest;
import com.primus.catalog.entity.CurriculumTopic;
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
	public ResponseEntity<Page<CurriculumTopic>> getAllCurriculumTopics(Pageable pageable) {
		Page<CurriculumTopic> allCurriculumTopics = topicService.getAllCurriculumTopics(pageable);
		return ResponseEntity.ok(allCurriculumTopics);
	}
	
	@GetMapping("/{id}")
    public ResponseEntity<CurriculumTopic> getCurriculumTopicById(@PathVariable UUID id) {
		CurriculumTopic curriculumTopic = topicService.getCurriculumTopicById(id);
        return ResponseEntity.ok(curriculumTopic);
    }
        
    @PostMapping
    public ResponseEntity<CurriculumTopic> createCurriculumTopic(@Valid @RequestBody CurriculumTopicRequest req) {
    	log.debug("Request data :[" + req + "]");
    	CurriculumTopic savedCurriculumTopic = topicService.createCurriculumTopic(req);
    	return new ResponseEntity<CurriculumTopic>(savedCurriculumTopic, HttpStatus.CREATED);
    }
    
	@PutMapping("/{id}")
	public CurriculumTopic updateCurriculumTopic(@PathVariable UUID id, @Valid @RequestBody CurriculumTopicRequest req) {
		return topicService.updateCurriculumTopic(id, req);
	}
	
	@DeleteMapping("/{id}")
    public ResponseEntity<String> deleteCurriculumTopic(@PathVariable("id") UUID id) {
		topicService.deleteCurriculumTopic(id);
    	String responseMesssage = "Curriculum Topic:{0}, deleted successfully.";
    	responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<Page<CurriculumTopic>> findCurriculumTopicByCurriculumVersionId(@RequestParam("curriculumVersionId") UUID versionId, Pageable pageable) {
		Page<CurriculumTopic> allCurriculumTopicsByVersion = topicService.findCurriculumTopicByCurriculumVersionId(versionId, pageable);
		return ResponseEntity.ok(allCurriculumTopicsByVersion);
	}

	@PatchMapping("/{id}/activate")
	public ResponseEntity<CurriculumTopic> activateCurriculumTopic(@PathVariable UUID id) {
		CurriculumTopic activated = topicService.activateCurriculumTopic(id);
		return ResponseEntity.ok(activated);
	}

}
