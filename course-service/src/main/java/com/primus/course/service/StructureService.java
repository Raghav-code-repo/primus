package com.primus.course.service;

import java.util.UUID;

import com.primus.course.dto.Requests;
import com.primus.course.dto.Responses;

import jakarta.validation.Valid;

public interface StructureService {

	public Responses.ModuleView addModule(UUID courseId, Requests.ModuleCreate req);
	public Responses.CourseModuleView getAllModule(UUID courseId);
	public Responses.ModuleView getModule(UUID courseId, UUID moduleId);
	public void deleteModule(UUID courseId, UUID moduleId);
	
	public Responses.LessonView addLesson(UUID moduleId, Requests.LessonCreate req);
	public Responses.ModuleLessonView getAllLesson(UUID moduleId);
	public Responses.LessonView getLesson(UUID moduleId, UUID lessonId);
	public void deleteLesson(UUID moduleId, UUID lessonId);
	
	public Responses.LessonSubtopicsView addLessonSubtopics(UUID lessonId, @Valid Requests.LessonSubopic req);
	public Responses.LessonSubtopicsView getLessonAllSubtopic(UUID lessonId);
	public Responses.LessonSubtopicView getLessonSubtopic(UUID lessonId, UUID subtopicId);
	public void deleteLessonSubtopic(UUID lessonId, UUID id);
	
	public Responses.LessonContentsView addLessonContents(UUID lessonId, @Valid Requests.LessonResource req);
	public Responses.LessonContentsView getLessonAllContent(UUID lessonId);
	public Responses.LessonContentView getLessonContent(UUID lessonId, UUID id);
	public void deleteLessonContent(UUID lessonId, UUID id);
	
	
}
