package com.primus.course.service.impl;

import com.primus.course.client.AcademicCatalogClient;
import com.primus.course.client.ContentServiceClient;
import com.primus.course.dto.Requests;
import com.primus.course.dto.Requests.LessonResource;
import com.primus.course.dto.Responses;
import com.primus.course.dto.Responses.ContentRef;
import com.primus.course.dto.Responses.LessonContentView;
import com.primus.course.dto.Responses.LessonContentsView;
import com.primus.course.dto.Responses.LessonView;
import com.primus.course.dto.Responses.ModuleView;
import com.primus.course.entity.Course;
import com.primus.course.entity.CourseLesson;
import com.primus.course.entity.CourseModule;
import com.primus.course.entity.CourseTarget;
import com.primus.course.entity.Enums;
import com.primus.course.entity.LessonContent;
import com.primus.course.entity.LessonSubtopic;
import com.primus.course.exception.ApiExceptions.*;
import com.primus.course.repository.CourseLessonRepository;
import com.primus.course.repository.CourseModuleRepository;
import com.primus.course.repository.CourseTargetRepository;
import com.primus.course.repository.LessonContentRepository;
import com.primus.course.repository.LessonSubtopicRepository;
import com.primus.course.service.CourseService;
import com.primus.course.service.StructureService;

import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class StructureServiceImpl implements StructureService {
	
	private static final Logger log = LoggerFactory.getLogger(StructureServiceImpl.class);
	private final CourseService courseService;
	private final CourseModuleRepository moduleRepo;
	private final CourseLessonRepository lessonRepo;
	private final LessonSubtopicRepository subtopicRepo;
	private final LessonContentRepository contentRepo;
	private final CourseTargetRepository targetRepo;
	private final AcademicCatalogClient catalogClient;
	private final ContentServiceClient contentClient;
	

	@Value("${course.module.max-per-course:5}")
	private int maxModulesPerCourse;
	
	@Value("${course.module.lesson.max-per-module:50}")
	private int maxLessonsPerModule;

	public StructureServiceImpl(CourseService cs, CourseModuleRepository m, CourseLessonRepository l,
			LessonSubtopicRepository s, LessonContentRepository c, CourseTargetRepository t, AcademicCatalogClient a,
			ContentServiceClient x) {
		this.courseService = cs;
		this.moduleRepo = m;
		this.lessonRepo = l;
		this.subtopicRepo = s;
		this.contentRepo = c;
		this.targetRepo = t;
		this.catalogClient = a;
		this.contentClient = x;
	}

	@Transactional
	public Responses.ModuleView addModule(UUID courseId, Requests.ModuleCreate req) {
		Course course = courseService.active(courseId);
		CourseModule module = new CourseModule();
		mapToModule(module, req);
//		 1. Lifecycle lock: prevent structural changes to live/archived/in review courses
		if(!courseService.checkCourseEditable(course))
			throw new Conflict("Cannot add modules to a " + course.getStatus() + " course.");
		
//		 2. Enforce max module quota per course
		validateMaxModuleLimit(courseId);
//		 3. Check for duplicates against existing DB rows
		validateDuplicateByModuleInCourse(courseId, module);
        module.setCourse(course);
		CourseModule savedModule = moduleRepo.save(module);
		return new Responses.ModuleView(savedModule.getId(), savedModule.getModuleName(), savedModule.getDescription(), savedModule.getDisplayOrder());
	}

	@Transactional(readOnly = true)
	public Responses.CourseModuleView getAllModule(UUID courseId) {
		Course course = courseService.active(courseId);
		List<ModuleView> moduleViews =  moduleRepo.findAllByCourseIdOrderByDisplayOrder(courseId).stream().map(
				m -> new Responses.ModuleView(m.getId(), m.getModuleName(), m.getDescription(), m.getDisplayOrder()))
				.toList();
		Responses.CourseModuleView courseModuleView = new Responses.CourseModuleView(course.getId(), course.getCourseCode(),course.getCourseName(), 
				course.getCourseDescription(),
				course.getDifficultyLevel(), course.getCourseType(), course.getStatus(), moduleViews);
		return courseModuleView;
	}
	
	@Transactional
	public Responses.ModuleView getModule(UUID courseId, UUID moduleId) {
		CourseModule module = moduleRepo.findByIdAndCourseId(moduleId, courseId)
				.orElseThrow(() -> new NotFound("Module not found"));
		return new Responses.ModuleView(module.getId(), module.getModuleName(), module.getDescription(), module.getDisplayOrder());
	}

	@Transactional
	public void deleteModule(UUID courseId, UUID moduleId) {
		CourseModule module = moduleRepo.findByIdAndCourseId(moduleId, courseId)
				.orElseThrow(() -> new NotFound("Module not found"));
		Course course = module.getCourse();
		if(!courseService.checkCourseEditable(course))
			throw new Conflict("Cannot delete module of a " + course.getStatus() + " course.");

		if (!lessonRepo.findAllByModuleIdOrderByDisplayOrder(moduleId).isEmpty())
			throw new Conflict("Delete or move lessons before deleting module.");
		moduleRepo.delete(module);
		log.debug("Module '"+moduleId +"' for course '"+courseId+"' deleted successfully.");
	}

	@Transactional
	public Responses.LessonView addLesson(UUID moduleId, Requests.LessonCreate req) {
		CourseLesson lesson = new CourseLesson();
		mapToLesson(lesson, req);
		CourseModule module = moduleRepo.findById(moduleId).orElseThrow(() -> new NotFound("Module not found"));
		Course course = module.getCourse();
//		 1. Lifecycle lock: prevent structural changes to live/archived/in review courses
		if(!courseService.checkCourseEditable(course))
			throw new Conflict("Cannot add lessons to a " + course.getStatus() + " course.");
		
//	     2. Enforce max lesson quota per module
		validateMaxLessonPerModuleLimit(moduleId);
//	     3. Check for duplicate module & displayOrders for new lesson against DB
		validateDuplicateByModuleAndLessonOrder(moduleId, lesson.getDisplayOrder());
		List<UUID> subIds = req.subtopicIds() == null ? List.of() : req.subtopicIds().stream().distinct().toList();
		checkTargetAndSubtopicMapping(subIds, course);
		
		lesson.setModule(module);
		CourseLesson savedLesson = lessonRepo.save(lesson);
		subtopicRepo.saveAll(subIds.stream().map(s -> new LessonSubtopic(savedLesson, s)).toList());
		if (req.resources() != null) {
			validateAndAddLessonContent(savedLesson, req.resources());
		}
		return new Responses.LessonView(savedLesson.getId(), savedLesson.getLessonName(), savedLesson.getDescription(), savedLesson.getDurationMinutes(),
				savedLesson.getDisplayOrder());
	}

	@Transactional(readOnly = true)
	public Responses.ModuleLessonView getAllLesson(UUID moduleId) {
		CourseModule module = moduleRepo.findById(moduleId).orElseThrow(() -> new NotFound("Module not found"));
		List<LessonView> LessonViews = lessonRepo.findAllByModuleIdOrderByDisplayOrder(moduleId).stream()
				.map(l -> new Responses.LessonView(l.getId(), l.getLessonName(), l.getDescription(),
						l.getDurationMinutes(), l.getDisplayOrder()))
				.toList();
		Responses.ModuleLessonView moduleLessonView = new Responses.ModuleLessonView(module.getId(), module.getModuleName(), module.getDescription(), module.getDisplayOrder(), LessonViews);
		return moduleLessonView;
	}
	
	@Transactional
	public Responses.LessonView getLesson(UUID moduleId, UUID lessonId) {
		CourseLesson lesson = lessonRepo.findByIdAndModuleId(lessonId, moduleId).orElseThrow(() -> new NotFound("Lesson not found"));
		return new Responses.LessonView(lesson.getId(), lesson.getLessonName(), lesson.getDescription(), lesson.getDurationMinutes(),
				lesson.getDisplayOrder());
	}

	@Transactional
	public void deleteLesson(UUID moduleId, UUID lessonId) {
		CourseLesson lesson = lessonRepo.findByIdAndModuleId(lessonId, moduleId)
				.orElseThrow(() -> new NotFound("Lesson not found"));
		CourseModule module = lesson.getModule();
		Course course = module.getCourse();
		if(!courseService.checkCourseEditable(course))
			throw new Conflict("Cannot delete lesson of a " + course.getStatus() + " course.");
		
		subtopicRepo.deleteAll(subtopicRepo.findAllByLessonId(lessonId));
		contentRepo.deleteAll(contentRepo.findAllByLessonId(lessonId));
		lessonRepo.delete(lesson);
		log.debug("Lesson '"+lessonId +"' for module '"+moduleId+"' and course '"+ course.getId()+"' deleted successfully.");
	}
	
	@Transactional
	public Responses.LessonSubtopicsView addLessonSubtopics(UUID lessonId, Requests.LessonSubopic req) {
		
		if (req == null || req.subtopicIds().isEmpty()) {
			throw new Conflict("Lesson subtopic must not be empty for given lesson:"+lessonId);
	    }
		CourseLesson lesson = lessonRepo.findById(lessonId).orElseThrow(() -> new NotFound("Lesson not found"));
		CourseModule module = lesson.getModule();
		Course course = module.getCourse();
		List<UUID> subtopicIds =  req.subtopicIds();
		if(!courseService.checkCourseEditable(course))
			throw new Conflict("Cannot add lesson subtopics to a " + course.getStatus() + " course.");
		
		checkDuplicateLessonSubtopic(lessonId, req);
		checkTargetAndSubtopicMapping(subtopicIds, course);
		
		subtopicRepo.saveAll(subtopicIds.stream().map(s -> new LessonSubtopic(lesson, s)).toList());
		List<LessonSubtopic> lessonSubtopics = subtopicRepo.findAllByLessonId(lesson.getId());
		Set<UUID> ids = lessonSubtopics.stream().map(LessonSubtopic::getSubtopicId).collect(Collectors.toSet());
		return new Responses.LessonSubtopicsView(lesson.getId(), lesson.getLessonName(), lesson.getDescription(), lesson.getDurationMinutes(),
				lesson.getDisplayOrder(), ids.stream().toList());
	}
	
	@Transactional(readOnly = true)
	public Responses.LessonSubtopicsView getLessonAllSubtopic(UUID lessonId){
		CourseLesson lesson = lessonRepo.findById(lessonId).orElseThrow(() -> new NotFound("Lesson not found"));
		List<LessonSubtopic> lessonSubtopics = subtopicRepo.findAllByLessonId(lesson.getId());
		Set<UUID> ids = lessonSubtopics.stream().map(LessonSubtopic::getSubtopicId).collect(Collectors.toSet());
		return new Responses.LessonSubtopicsView(lesson.getId(), lesson.getLessonName(), lesson.getDescription(), lesson.getDurationMinutes(),
				lesson.getDisplayOrder(), ids.stream().toList());
	}

	@Override
	public Responses.LessonSubtopicView getLessonSubtopic(UUID lessonId, UUID id) {
		CourseLesson lesson = lessonRepo.findById(lessonId).orElseThrow(() -> new NotFound("Lesson not found"));
		LessonSubtopic lessonSubtopic = subtopicRepo.findByIdAndLessonId(id, lessonId).orElseThrow(() -> new NotFound("Subtopic id not found"));
		return new Responses.LessonSubtopicView(lesson.getId(), lesson.getLessonName(), lesson.getDescription(), lesson.getDurationMinutes(),
				lesson.getDisplayOrder(), lessonSubtopic.getSubtopicId());
	}
	
	@Transactional
	public void deleteLessonSubtopic(UUID lessonId, UUID id) {
		LessonSubtopic lessonSubtopic = subtopicRepo.findByIdAndLessonId(id, lessonId).orElseThrow(() -> new NotFound("Subtopic id not found"));
		CourseLesson lesson = lessonSubtopic.getLesson();
		CourseModule module = lesson.getModule();
		Course course = module.getCourse();
		if(!courseService.checkCourseEditable(course))
			throw new Conflict("Cannot delete lesson subtopics of a " + course.getStatus() + " course.");
		subtopicRepo.delete(lessonSubtopic);
		log.debug("Subtopic '"+id +"' for lesson '"+lessonId+"' for module '"+module.getId()+"' and course '"+ course.getId()+"' deleted successfully.");
	}

	@Override
	@Transactional
	public LessonContentsView addLessonContents(UUID lessonId, @Valid LessonResource req) {
		
		if (req == null || req.resources().isEmpty()) {
			throw new Conflict("Lesson contents must not be empty for given lesson:" + lessonId);
		}

		CourseLesson lesson = lessonRepo.findById(lessonId).orElseThrow(() -> new NotFound("Lesson not found"));
		CourseModule module = lesson.getModule();
		Course course = module.getCourse();
		if (!courseService.checkCourseEditable(course))
			throw new Conflict("Cannot add lesson contents to a " + course.getStatus() + " course.");

		checkDuplicateLessonContent(lessonId, req.resources());
		validateAndAddLessonContent(lesson, req.resources());

		List<LessonContent> lessonContents = contentRepo.findAllByLessonId(lessonId);
		List<ContentRef> contentRefs = lessonContents.stream()
				.map(lc -> new Responses.ContentRef(lc.getId(), lc.getContentId(), lc.getContentVersionId(), lc.getDisplayOrder())).toList();

		return new Responses.LessonContentsView(lesson.getId(), lesson.getLessonName(), lesson.getDescription(),
				lesson.getDurationMinutes(), lesson.getDisplayOrder(), contentRefs);
	}

	@Override
	@Transactional(readOnly = true)
	public LessonContentsView getLessonAllContent(UUID lessonId) {
		CourseLesson lesson = lessonRepo.findById(lessonId).orElseThrow(() -> new NotFound("Lesson not found"));
		List<LessonContent> lessonContents = contentRepo.findAllByLessonId(lessonId);
		List<ContentRef> contentRefs = lessonContents.stream().map(lc -> new Responses.ContentRef(lc.getId(), lc.getContentId(), 
				lc.getContentVersionId(), lc.getDisplayOrder())).toList();
		return new Responses.LessonContentsView(lesson.getId(), lesson.getLessonName(), lesson.getDescription(), lesson.getDurationMinutes(),
				lesson.getDisplayOrder(), contentRefs);
	}

	@Override
	@Transactional
	public LessonContentView getLessonContent(UUID lessonId, UUID id) {
		CourseLesson lesson = lessonRepo.findById(lessonId).orElseThrow(() -> new NotFound("Lesson not found"));
		LessonContent lessonContent = contentRepo.findByIdAndLessonId(id, lessonId).orElseThrow(() -> new NotFound("Content id not found"));
		return new LessonContentView(lesson.getId(), lesson.getLessonName(), lesson.getDescription(), lesson.getDurationMinutes(),
				lesson.getDisplayOrder(), new ContentRef(lessonContent.getId(), lessonContent.getContentId(), lessonContent.getContentVersionId(), 
						lessonContent.getDisplayOrder()));
	}

	@Override
	@Transactional
	public void deleteLessonContent(UUID lessonId, UUID id) {
		LessonContent lessonContent = contentRepo.findByIdAndLessonId(id, lessonId).orElseThrow(() -> new NotFound("Content id not found"));
		CourseLesson lesson = lessonContent.getLesson();
		CourseModule module = lesson.getModule();
		Course course = module.getCourse();
		if (!courseService.checkCourseEditable(course))
			throw new Conflict("Cannot delete lesson contents from a " + course.getStatus() + " course.");
		contentRepo.delete(lessonContent);
		log.debug("Lesson content '"+id +"' for lesson '"+lessonId+"' for module '"+module.getId()+"' and course '"+ course.getId()+"' deleted successfully.");
		
	}

	private static CourseModule mapToModule(CourseModule module, Requests.ModuleCreate req) {

		module.setModuleName(req.moduleName().trim());
		if(req.description() != null)
			module.setDescription(req.description().trim());
		else
			module.setDescription(req.description());
		module.setDisplayOrder(req.displayOrder());
		return module;
	}
	

	private void validateMaxModuleLimit(UUID courseId) {
		long existingModuleCount = moduleRepo.countByCourseId(courseId);
	    if (existingModuleCount + 1 > maxModulesPerCourse) {
	        throw new Conflict(
	                "Adding this module exceeds the maximum limit of " + maxModulesPerCourse + " modules per course.");
	    }
	}
	
	private void validateDuplicateByModuleInCourse(UUID courseId, CourseModule module) {
		if (moduleRepo.existsByCourseIdAndModuleNameIgnoreCase(courseId, module.getModuleName())) {
            throw new Conflict("Duplicate module name '" + module.getModuleName() + "' in this course.");
        }
        if (moduleRepo.existsByCourseIdAndDisplayOrder(courseId, module.getDisplayOrder())) {
            throw new Conflict("Display order '" + module.getDisplayOrder() + "' is already occupied in this course.");
        }
	}
	
	private static CourseLesson mapToLesson(CourseLesson lesson, Requests.LessonCreate req) {
		
		lesson.setLessonName(req.lessonName().trim());
		if(req.description() != null)
			lesson.setDescription(req.description().trim());
		else
			lesson.setDescription(req.description());
		lesson.setDurationMinutes(req.durationMinutes());
		lesson.setDisplayOrder(req.displayOrder());
		return lesson;
	}
	
	private void validateMaxLessonPerModuleLimit(UUID moduleId) {
		long existingLessonCount = lessonRepo.countByModuleId(moduleId);
	    if (existingLessonCount + 1 > maxLessonsPerModule) {
	        throw new Conflict(String.format(
	                "Adding %d more lesson exceeds the maximum limit of %d lessons per module (currently %d).",
	                1, maxLessonsPerModule, existingLessonCount));
	    }
	}
	
	private void validateDuplicateByModuleAndLessonOrder(UUID moduleId,int displayOrder) {
		if (lessonRepo.existsByModuleIdAndDisplayOrder(moduleId, displayOrder)) {
            throw new Conflict(
                    "Display order '" + displayOrder + "' is already occupied for module '"+moduleId+"'.");
        }
	}
	
	private void validateAndAddLessonContent(CourseLesson savedLesson, List<Requests.ContentRef> resources) {
		
		for (Requests.ContentRef ref : resources) {
			if (!contentClient.approvedAndPublished(ref.contentId(), ref.contentVersionId()))
				throw new Invalid("Content version '"+ref.contentVersionId()+"' is not published for content '" + ref.contentId()+"'");
			contentRepo.save(new LessonContent(savedLesson, ref.contentId(), ref.contentVersionId(), ref.displayOrder()));
		}
	}
	

	private void checkDuplicateLessonSubtopic(UUID lessonId, Requests.LessonSubopic req) {
		
		for (UUID sid : req.subtopicIds()) {
			if (subtopicRepo.existsByLessonIdAndSubtopicId(lessonId, sid)) {
				throw new Invalid("Duplicate subtopic '" + sid + "' in lesson '"+lessonId+"'");
			}
		}
	}
	
	private void checkDuplicateLessonContent(UUID lessonId, List<Requests.ContentRef>  resources) {
		
		for (Requests.ContentRef ref : resources) {
			if (contentRepo.existsByLessonIdAndContentVersionId(lessonId, ref.contentVersionId())) {
				throw new Invalid("Duplicate lesson content '" + ref.contentVersionId() + "' in lesson '"+lessonId+"'");
			}
		}
	}
	
	private void checkTargetAndSubtopicMapping(List<UUID> subtopicIds, Course course) {
		
		List<CourseTarget> courseTargets = targetRepo.findAllByCourseId(course.getId());
		List<UUID> curriculumVersions = courseTargets.stream().map(CourseTarget::getCurriculumVersionId).toList();
		Set<UUID> curriculumVersionsAsSet = curriculumVersions.stream().collect(Collectors.toSet());
		
		if(!subtopicIds.isEmpty() && curriculumVersionsAsSet.isEmpty()) {
			throw new Conflict("Assign target curriculum for this course:"+ course.getId()+" before mapping a subtopic:"+subtopicIds);
		}
		for (UUID sid : subtopicIds)
			if (!catalogClient.subtopicBelongsToTargets(sid, curriculumVersionsAsSet))
				throw new Invalid("Subtopic ["+sid+"] is not part of  course's curriculum targets: " + curriculumVersionsAsSet);
	}

	
	
}
