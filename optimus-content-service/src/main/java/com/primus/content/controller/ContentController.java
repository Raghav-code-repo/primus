package com.primus.content.controller;

import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.primus.content.dto.ContentViewResponse;
import com.primus.content.dto.CreateContentRequest;
import com.primus.content.service.ContentManagementService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/content/lessons")
public class ContentController {
	
	private static final Logger log = LoggerFactory.getLogger(ContentController.class);
	private final ContentManagementService contentService;
	
	public ContentController(ContentManagementService contentService) {
		super();
		this.contentService = contentService;
	}
	
	@PostMapping
	ResponseEntity<ContentViewResponse> create(@Valid @RequestBody CreateContentRequest r) {
		log.info("Content request:"+r);
		return ResponseEntity.status(201).body(contentService.create(r));
	}

	@GetMapping
	List<ContentViewResponse> list() {
		return contentService.list();
	}

	@GetMapping("/{id}")
	ContentViewResponse get(@PathVariable UUID id) {
		return contentService.get(id);
	}

}
