package com.primus.course.controller;


import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.primus.course.dto.Requests.OfferingCreate;
import com.primus.course.dto.Requests.SessionCreate;
import com.primus.course.dto.Responses.OfferingView;
import com.primus.course.dto.Responses.SessionView;
import com.primus.course.service.OfferingService;

import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class OfferingController {
	private final OfferingService service;

	public OfferingController(OfferingService s) {
		service = s;
	}

	@PostMapping("/courses/{courseId}/offerings")
	public ResponseEntity<OfferingView> addOfferingToCourse(@PathVariable UUID courseId, @Valid @RequestBody OfferingCreate req) {
		return ResponseEntity.status(HttpStatus.CREATED).body(service.addOfferingToCourse(courseId, req));
	}
	
	@PutMapping("/courses/{courseId}/offerings/{offeringId}")
	public ResponseEntity<OfferingView> updateOffering(@PathVariable UUID courseId, @PathVariable UUID offeringId, 
			@Valid @RequestBody OfferingCreate request) {
	    return ResponseEntity.ok(service.updateOffering(courseId, offeringId, request));
	}

	@GetMapping("/courses/{courseId}/offerings")
	public List<OfferingView> getAllOfferingForCourse(@PathVariable UUID courseId) {
		return service.getAllOfferingForCourse(courseId);
	}
	
	@PostMapping("/offerings/{offeringId}/open-enrollment")
	public OfferingView openEnrollment(@PathVariable UUID offeringId) {
		return service.openEnrollment(offeringId);
	}
	
	@PostMapping("/offerings/{offeringId}/start-batch")
	public OfferingView startBatch(@PathVariable UUID offeringId) {
		return service.startBatch(offeringId);
	}
	
	@DeleteMapping("/courses/{courseId}/offerings/{offeringId}")
	public ResponseEntity<Void> deleteOffering(@PathVariable UUID courseId, @PathVariable UUID offeringId) {
		service.deleteOffering(courseId, offeringId);
	    return ResponseEntity.noContent().build();
	}

	@PostMapping("/offerings/{offeringId}/sessions")
	public ResponseEntity<List<SessionView>> createClassSessions(@PathVariable UUID offeringId, @Valid @RequestBody SessionCreate req) {
		return ResponseEntity.status(HttpStatus.CREATED).body(service.createClassSessions(offeringId, req));
	}
	
	@PutMapping("/offerings/{offeringId}/sessions/regenerate")
	public ResponseEntity<List<SessionView>> regenerateClassSessions(
	        @PathVariable UUID offeringId,
	        @Valid @RequestBody SessionCreate req) {
	    return ResponseEntity.ok(service.regenerateClassSessions(offeringId, req));
	}
	
	@PutMapping("/offerings/{offeringId}/sessions/{sessionId}")
	public ResponseEntity<SessionView> updateClassSession(
	        @PathVariable UUID offeringId, @PathVariable UUID sessionId, @Valid @RequestBody SessionCreate request) {
	    return ResponseEntity.ok(service.updateClassSession(offeringId, sessionId, request));
	}

	@GetMapping("/offerings/{offeringId}/sessions")
	public ResponseEntity<List<SessionView>> listClassSessions(@PathVariable UUID offeringId) {
		return ResponseEntity.ok(service.getAllClassSession(offeringId));
	}
	
	@DeleteMapping("/offerings/{offeringId}/sessions/{sessionId}")
	public ResponseEntity<Void> deleteClassSession(@PathVariable UUID offeringId, @PathVariable UUID sessionId) {
		service.deleteClassSession(offeringId, sessionId);
		return ResponseEntity.noContent().build();
	}
}
