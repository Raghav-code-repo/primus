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

import com.primus.catalog.dto.CreateTopicRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.Topic;
import com.primus.catalog.service.TopicService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/topics")
public class TopicController {
	
    private static final Logger log = LoggerFactory.getLogger(TopicController.class);
	private final TopicService topicService;
	
	public TopicController(TopicService topicService) {
		super();
		this.topicService = topicService;
	}
	
	@GetMapping
	public ResponseEntity<List<Topic>> getAllTopics(
			@RequestParam(required = false) Long subjectId,
			@RequestParam(required = false) String status) {
		List<Topic> result;
		if (subjectId != null) {
			final CatalogStatus topicStatus = resolveStatus(status);
			log.info("Retrieving master topics for subjectId={} status={}", subjectId, topicStatus);
			List<Topic> fetched = topicService.getTopicsBySubjectId(subjectId);
			if (topicStatus != null) {
				result = fetched.stream().filter(t -> t.getStatus() == topicStatus).toList();
			} else {
				result = fetched;
			}
		} else {
			log.info("Retrieving all master topics");
			result = topicService.getAllTopics();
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
	public ResponseEntity<Topic> getTopicById(@PathVariable("id") Long id) {
		Topic topic = topicService.getTopicById(id);
		return ResponseEntity.ok(topic);
	}

	@PostMapping
	public ResponseEntity<Topic> createTopic(@Valid @RequestBody CreateTopicRequest req) {
		log.debug("Request data :[" + req + "]");
		Topic savedTopic = topicService.createTopic(req);
		return new ResponseEntity<Topic>(savedTopic, HttpStatus.CREATED);

	}
	
	@PutMapping("/{id}")
	public ResponseEntity<Topic> updateTopic(@PathVariable Long id,@Valid @RequestBody CreateTopicRequest req) {
		Topic topic = topicService.updateTopic(id, req);
        return ResponseEntity.ok(topic);
	}
    
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteTopic(@PathVariable("id") Long id) {
    	topicService.deleteTopic(id);
    	String responseMesssage = "Topic:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<Topic> findTopicByTopicCode(@RequestParam("topicCode") String code) {
		Topic topic = topicService.findTopicByTopicCode(code);
		return ResponseEntity.ok(topic);
	}
	
	@PatchMapping("/{id}/activate")
	public ResponseEntity<Topic> activateTopic(@PathVariable Long id) {
	    return ResponseEntity.ok(topicService.activateTopic(id));
	}

}
