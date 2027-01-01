package com.primus.course.controller;

import com.primus.course.dto.Requests;
import com.primus.course.dto.Responses;
import com.primus.course.service.CourseService;

import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/courses")
public class CourseController {

	private static final Logger log = LoggerFactory.getLogger(CourseController.class);
    private final CourseService service;

    public CourseController(CourseService service) {
        this.service = service;
    }

    @PostMapping
	public ResponseEntity<Responses.CourseTargetView> createCourse(@Valid @RequestBody Requests.CourseCreate req) {
    	log.debug("Create course data :["+req+"]");
		return ResponseEntity.status(201).body(service.createCourse(req));
	}
    
    @PutMapping("/{id}")
	public Responses.CourseTargetView updateCourse(@PathVariable UUID id, @Valid @RequestBody Requests.CourseCreate req) {
    	log.debug("Update course data :["+req+"]");
		return service.updateCourse(id, req);
	}
    
    @PostMapping("/{id}/targets")
	public ResponseEntity<Responses.CourseTargetView> createTarget(@PathVariable UUID id, @Valid @RequestBody Requests.CourseTarget req) {
    	log.debug("Create course target data :["+req+"]");
    	return ResponseEntity.status(201).body(service.createTarget(id, req));
	}
    
    @PutMapping("/{id}/targets")
   	public Responses.CourseTargetView updateTarget(@PathVariable UUID id, @Valid @RequestBody Requests.CourseTarget req) {
       	log.debug("Update course target data :["+req+"]");
       	return service.updateTarget(id, req);
   	}
    
	@GetMapping
	public List<Responses.CourseTargetView> getAllCourseTarget() {
		log.debug("Get Courses View");
		return service.getAllCourseTarget();
	}

	@GetMapping("/{id}")
	public Responses.CourseTargetView getCourseTarget(@PathVariable UUID id) {
		return service.getCourseTarget(id);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable UUID id) {
		service.delete(id);
		return ResponseEntity.noContent().build();
	}
	
	@PostMapping("/{id}/submit-review")
	public Responses.CourseTargetView submitToReview(@PathVariable UUID id) {
		return service.submitToReview(id);
	}

	@PostMapping("/{id}/publish")
	public Responses.CourseTargetView publish(@PathVariable UUID id) {
		return service.publish(id);
	}

	@PostMapping("/{id}/archive")
	public Responses.CourseTargetView archive(@PathVariable UUID id) {
		return service.archive(id);
	}
}