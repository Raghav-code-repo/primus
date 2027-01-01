package com.primus.course.controller;


import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.primus.course.dto.Requests;
import com.primus.course.dto.Responses;
import com.primus.course.service.StructureService;

import java.text.MessageFormat;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class StructureController {
	private final StructureService service;

	public StructureController(StructureService s) {
		service = s;
	}

	@PostMapping("/courses/{courseId}/modules")
	public Responses.ModuleView addModule(@PathVariable UUID courseId, @Valid @RequestBody Requests.ModuleCreate req) {
		return service.addModule(courseId, req);
	}

	@GetMapping("/courses/{courseId}/modules")
	public Responses.CourseModuleView getAllModule(@PathVariable UUID courseId) {
		return service.getAllModule(courseId);
	}
	
	@GetMapping("/courses/{courseId}/modules/{moduleId}")
	public Responses.ModuleView getModule(@PathVariable UUID courseId, @PathVariable UUID moduleId) {
		return service.getModule(courseId, moduleId);
	}

	@DeleteMapping("/courses/{courseId}/modules/{moduleId}")
	public ResponseEntity<String> deleteModule(@PathVariable UUID courseId, @PathVariable UUID moduleId) {
		service.deleteModule(courseId, moduleId);
		String responseMesssage = "Module:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, moduleId);
		return ResponseEntity.ok(responseMesssage);
	}

	@PostMapping("/modules/{moduleId}/lessons")
	public Responses.LessonView addLesson(@PathVariable UUID moduleId, @Valid @RequestBody Requests.LessonCreate req) {
		return service.addLesson(moduleId, req);
	}

	@GetMapping("/modules/{moduleId}/lessons")
	public Responses.ModuleLessonView getAllLesson(@PathVariable UUID moduleId) {
		return service.getAllLesson(moduleId);
	}
	
	@GetMapping("/modules/{moduleId}/lessons/{lessonId}")
	public Responses.LessonView getLesson(@PathVariable UUID moduleId, @PathVariable UUID lessonId) {
		return service.getLesson(moduleId, lessonId);
	}

	@DeleteMapping("/modules/{moduleId}/lessons/{lessonId}")
	public void deleteLesson(@PathVariable UUID moduleId, @PathVariable UUID lessonId) {
		service.deleteLesson(moduleId, lessonId);
	}
	
	@PostMapping("/lessons/{lessonId}/lesson-subtopics")
	public Responses.LessonSubtopicsView addLessonSubtopics(@PathVariable UUID lessonId, @Valid  @RequestBody Requests.LessonSubopic req) {
		return service.addLessonSubtopics(lessonId, req);
	}
	
	@GetMapping("/lessons/{lessonId}/lesson-subtopics")
	public Responses.LessonSubtopicsView getLessonAllSubtopic(@PathVariable UUID lessonId) {
		return service.getLessonAllSubtopic(lessonId);
	}
	
	@GetMapping("/lessons/{lessonId}/lesson-subtopics/{id}")
	public Responses.LessonSubtopicView getLessonSubtopic(@PathVariable UUID lessonId, @PathVariable UUID id) {
		return service.getLessonSubtopic(lessonId, id);
	}
	
	@DeleteMapping("/lessons/{lessonId}/lesson-subtopics/{id}")
	public void deleteLessonSubtopic(@PathVariable UUID lessonId, @PathVariable UUID id) {
		service.deleteLessonSubtopic(lessonId, id);
	}
	
	@PostMapping("/lessons/{lessonId}/lesson-contents")
	public Responses.LessonContentsView addLessonContents(@PathVariable UUID lessonId, @Valid  @RequestBody Requests.LessonResource req) {
		return service.addLessonContents(lessonId, req);
	}
	
	@GetMapping("/lessons/{lessonId}/lesson-contents")
	public Responses.LessonContentsView getLessonAllContent(@PathVariable UUID lessonId) {
		return service.getLessonAllContent(lessonId);
	}
	
	@GetMapping("/lessons/{lessonId}/lesson-contents/{id}")
	public Responses.LessonContentView getLessonContent(@PathVariable UUID lessonId, @PathVariable UUID id) {
		return service.getLessonContent(lessonId, id);
	}
	
	@DeleteMapping("/lessons/{lessonId}/lesson-contents/{id}")
	public void deleteLessonContent(@PathVariable UUID lessonId, @PathVariable UUID id) {
		service.deleteLessonContent(lessonId, id);
	}
}
