package com.primus.content.controller;

import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.primus.content.dto.Actor;
import com.primus.content.dto.DecisionInputRequest;
import com.primus.content.dto.EditVersionRequest;
import com.primus.content.dto.FeedbackInputRequest;
import com.primus.content.dto.FeedbackViewResponse;
import com.primus.content.dto.MappingInputRequest;
import com.primus.content.dto.NewVersionRequest;
import com.primus.content.dto.ResolveInputRequest;
import com.primus.content.dto.VersionViewResponse;
import com.primus.content.dto.WorkflowViewResponse;
import com.primus.content.service.ContentVersionService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1")
public class VersionController {
	
	private static final Logger log = LoggerFactory.getLogger(VersionController.class);
	private final ContentVersionService versionService;
	
	public VersionController(ContentVersionService versionService) {
		super();
		this.versionService = versionService;
	}
	
	@PostMapping("/contents/{id}/versions")
	public ResponseEntity<VersionViewResponse> newVersion(@PathVariable UUID id, @Valid @RequestBody NewVersionRequest req) {
		return ResponseEntity.status(201).body(versionService.newVersion(id, req));
	}
	
	@GetMapping("/versions/{id}")
	public VersionViewResponse getVersion(@PathVariable UUID id) {
		return versionService.getVersion(id);
	}
	
	@PutMapping("/versions/{id}")
	public VersionViewResponse editVersion(@PathVariable UUID id, @Valid @RequestBody EditVersionRequest req) {
		return versionService.editVersion(id, req);
	}

	@PostMapping(value = "/versions/{id}/file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public VersionViewResponse uploadFile(@PathVariable UUID id, @RequestPart("file") MultipartFile fil) {
		return versionService.uploadFile(id, fil);
	}

	@PutMapping("/versions/{id}/mappings")
	public VersionViewResponse mapContentsToCurriculumSubtopic(@PathVariable UUID id, @Valid @RequestBody MappingInputRequest req) {
		log.info("curriculumSubtopicIds:"+req.curriculumSubtopicIds());
		return versionService.mapContentsToCurriculumSubtopic(id, req);
	}
	
	@PostMapping("/versions/{id}/submit-review")
	public VersionViewResponse submitVersionToReview(@PathVariable UUID id, @Valid @RequestBody Actor user) {
		return versionService.submitVersionToReview(id, user);
	}

	@PostMapping("/versions/{id}/feedback")
	public ResponseEntity<FeedbackViewResponse> addReviewFeedback(@PathVariable UUID id, @Valid @RequestBody FeedbackInputRequest req) {
		return ResponseEntity.status(201).body(versionService.addReviewFeedback(id, req));
	}

	@GetMapping("/versions/{id}/feedback")
	public List<FeedbackViewResponse> feedbackList(@PathVariable UUID id) {
		return versionService.feedbackList(id);
	}

	@PostMapping("/feedback/{id}/resolve")
	public FeedbackViewResponse resolve(@PathVariable UUID id, @Valid @RequestBody ResolveInputRequest req) {
		return versionService.resolve(id, req);
	}

	@PostMapping("/versions/{id}/decision")
	public VersionViewResponse decision(@PathVariable UUID id, @Valid @RequestBody DecisionInputRequest req) {
		return versionService.decide(id, req);
	}
	
	@PostMapping("/versions/{id}/return-to-draft")
	public VersionViewResponse draft(@PathVariable UUID id, @Valid @RequestBody Actor user) {
		return versionService.returnDraft(id, user);
	}

	@PostMapping("/versions/{id}/publish")
	public VersionViewResponse publish(@PathVariable UUID id, @Valid @RequestBody Actor user) {
		return versionService.publish(id, user);
	}
	
	@GetMapping("/versions/{id}/workflow-history")
	List<WorkflowViewResponse> history(@PathVariable UUID id) {
		return versionService.history(id);
	}
	
}
