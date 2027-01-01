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

import com.primus.catalog.dto.CreateSubtopicRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.Subtopic;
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
	public ResponseEntity<List<Subtopic>> getAllSubtopics(
			@RequestParam(required = false) Long topicId,
			@RequestParam(required = false) String status) {
		List<Subtopic> result;
		if (topicId != null) {
			final CatalogStatus subtopicStatus = resolveStatus(status);
			log.info("Retrieving master subtopics for topicId={} status={}", topicId, subtopicStatus);
			List<Subtopic> fetched = subtopicService.getSubtopicsByTopicId(topicId);
			if (subtopicStatus != null) {
				result = fetched.stream().filter(s -> s.getStatus() == subtopicStatus).toList();
			} else {
				result = fetched;
			}
		} else {
			log.info("Retrieving all master subtopics");
			result = subtopicService.getAllSubtopics();
		}
		return ResponseEntity.ok(result);
	}

	private static CatalogStatus resolveStatus(String status) {
		if (status == null || status.isBlank()) {
			return null;
		}
		try {
			return CatalogStatus.valueOf(status.trim().toUpperCase());
		} catch (IllegalArgumentException ex) {
			log.warn("Ignoring invalid status filter: {}", status);
			return null;
		}
	}

	@GetMapping("/{id}")
	public ResponseEntity<Subtopic> getSubtopicById(@PathVariable("id") Long id) {
		Subtopic subtopic = subtopicService.getSubtopicById(id);
		return ResponseEntity.ok(subtopic);
	}

	@PostMapping
	public ResponseEntity<Subtopic> createSubtopic(@Valid @RequestBody CreateSubtopicRequest req) {
		log.debug("Request data :[" + req + "]");
		Subtopic savedSubTopic = subtopicService.createSubtopic(req);
		return new ResponseEntity<Subtopic>(savedSubTopic, HttpStatus.CREATED);

	}
	
	@PutMapping("/{id}")
	public ResponseEntity<Subtopic> updateSubtopic(@PathVariable Long id,@Valid @RequestBody CreateSubtopicRequest req) {
		Subtopic subtopic = subtopicService.updateSubtopic(id, req);
        return ResponseEntity.ok(subtopic);
	}
    
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteSubtopic(@PathVariable("id") Long id) {
    	subtopicService.deleteSubtopic(id);
    	String responseMesssage = "Subtopic:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<Subtopic> findSubtopicBySubtopicCode(@RequestParam("subtopicCode") String code) {
		Subtopic subtopic = subtopicService.findSubtopicBySubtopicCode(code);
		return ResponseEntity.ok(subtopic);
	}
	
	@PatchMapping("/{id}/activate")
	public ResponseEntity<Subtopic> activateSubtopic(@PathVariable Long id) {
	    return ResponseEntity.ok(subtopicService.activateSubtopic(id));
	}
}
