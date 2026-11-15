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

import com.primus.catalog.dto.TopicDto;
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
	public ResponseEntity<List<TopicDto>> getAllTopics() {
		List<TopicDto> topics = topicService.getAllTopics();
		return ResponseEntity.ok(topics);
	}

	@GetMapping("/{id}")
	public ResponseEntity<TopicDto> getTopicById(@PathVariable("id") Long id) {
		TopicDto topicDto = topicService.getTopicById(id);
		return ResponseEntity.ok(topicDto);
	}

	@PostMapping
	public ResponseEntity<TopicDto> createTopic(@Valid @RequestBody TopicDto dto) {
		log.debug("Request data :[" + dto + "]");
		TopicDto savedTopic = topicService.createTopic(dto);
		return new ResponseEntity<TopicDto>(savedTopic, HttpStatus.CREATED);

	}
	
	@PutMapping("/{id}")
	public ResponseEntity<TopicDto> updateTopic(@PathVariable Long id,@Valid @RequestBody TopicDto dto) {
		TopicDto topicDto = topicService.updateTopic(id, dto);
        return ResponseEntity.ok(topicDto);
	}
    
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteTopic(@PathVariable("id") Long id) {
    	topicService.deleteTopic(id);
    	String responseMesssage = "Topic:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<TopicDto> findTopicByCode(@RequestParam("topicCode") String code) {
		TopicDto topicDto = topicService.findTopicByCode(code);
		return ResponseEntity.ok(topicDto);
	}

}
