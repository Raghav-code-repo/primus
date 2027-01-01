package com.primus.course.service.impl;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.primus.course.client.AcademicCatalogClient;
import com.primus.course.dto.CurriculumMetadataResponse;
import com.primus.course.dto.Requests;
import com.primus.course.dto.Responses;
import com.primus.course.dto.Responses.CourseTargetView;
import com.primus.course.entity.*;
import com.primus.course.entity.Enums.CourseDifficultyLevel;
import com.primus.course.entity.Enums.CourseType;
import com.primus.course.exception.ApiExceptions.Conflict;
import com.primus.course.exception.ApiExceptions.Invalid;
import com.primus.course.exception.ApiExceptions.NotFound;
import com.primus.course.repository.CourseLessonRepository;
import com.primus.course.repository.CourseModuleRepository;
import com.primus.course.repository.CourseRepository;
import com.primus.course.repository.CourseTargetRepository;
import com.primus.course.service.CourseService;

import org.springframework.transaction.annotation.Transactional;

@Service
public class CourseServiceImpl implements CourseService{

	private static final Logger log = LoggerFactory.getLogger(CourseServiceImpl.class);
	private final CourseRepository courseRepo;
	private final CourseTargetRepository courseTargetRepo;
	private final CourseModuleRepository moduleRepo;
	private final CourseLessonRepository lessonRepo;
	private final AcademicCatalogClient catalogClient;
	
	@Value("${course.max-drafts:10}")
	private int maxDraftCourses;
	
	@Value("${course.taraget.max-per-course:3}")
	private int maxTargetsPerCourse;

	public CourseServiceImpl(CourseRepository c, CourseTargetRepository t, CourseModuleRepository m, CourseLessonRepository l, AcademicCatalogClient a) {
		this.courseRepo = c;
		this.courseTargetRepo = t;
		this.moduleRepo = m;
		this.lessonRepo = l;
		this.catalogClient = a;
	}

	@Transactional
	public Responses.CourseTargetView createCourse(Requests.CourseCreate req) {
		
		log.debug("Create Course :["+req+"]");
		Course course = new Course();
		mapToCourse(course, req);
//		 1. Cap uncompleted DRAFT courses to stop multiple course creation loop
		validateMaxCourseLimit();
//	  	2. Block duplicate active course with same Title + Track + Level
		validateDuplicateCourse(course, false);
		
		Course savedCourse = courseRepo.save(course);
		Set<UUID> ids = new LinkedHashSet<>();
		return view(savedCourse, ids.stream().toList());
	}
	
	@Transactional
	public Responses.CourseTargetView updateCourse(UUID courseId, Requests.CourseCreate req) {

		Course course = active(courseId);
		if(!checkCourseEditable(course))
			throw new Conflict("Cannot modify to a " + course.getStatus() + " course.");

		boolean difficultyChanged = course.getDifficultyLevel() != req.difficultyLevel();
		mapToCourse(course, req);
		validateDuplicateCourse(course, true);
		List<CourseTarget> targets = courseTargetRepo.findAllByCourseId(courseId);
//		 Only regenerate if a target already exists AND difficulty changed
		if (difficultyChanged && !targets.isEmpty()) {
			String updatedCode = generateOrRegenerateCode(course, targets);
			if (courseRepo.existsByCourseCodeAndDeletedFalse(updatedCode))
				throw new Conflict("Course code already exists");
			course.setCourseCode(updatedCode);
		}
		Course savedCourse = courseRepo.save(course);
		Set<UUID> ids = targets.stream().map(CourseTarget::getCurriculumVersionId).collect(Collectors.toSet());
		return view(savedCourse, ids.stream().toList());
	}
	
	@Transactional
	public Responses.CourseTargetView createTarget(UUID courseId, Requests.CourseTarget req) {

		Course savedCourse = active(courseId);
//		 1. Lifecycle lock: prevent structural changes to live/archived/in review courses
		if(!checkCourseEditable(savedCourse))
			throw new Conflict("Cannot create new target curriculum list of a " + savedCourse.getStatus() + " course.");

		if (req == null || req.curriculumVersionIds().isEmpty()) {
			throw new Conflict("At least one target curriculum must be provided for this course:"+courseId);
	    }
		
//		 2. Enforce max course target per course
		validateMaxTargetLimit(courseId);
//		 3. Check for duplicate curriculum Version within the incoming request AND against DB
		Set<UUID> seenTargets = new HashSet<>();
		List<CourseTarget> targetsToBeAdded = new ArrayList<CourseTarget>();
		
		for(UUID curriculumVersionId: req.curriculumVersionIds()) {
			
			if (!seenTargets.add(curriculumVersionId)
	                || courseTargetRepo.existsByCourseIdAndCurriculumVersionId(courseId, curriculumVersionId)) {
	            throw new Invalid("Duplicate curriculum Version Id '" + curriculumVersionId + "' in this course target.");
	        }
			
			CourseTarget courseTarget= new CourseTarget(savedCourse, curriculumVersionId);
			targetsToBeAdded.add(courseTarget);
		}
		checkCurriculumVersionExistInCatalog(seenTargets);
		
		List<CourseTarget> existingTargets = courseTargetRepo.findAllByCourseId(courseId);
		List<CourseTarget> allUpdatedTargets = new ArrayList<>(existingTargets);
		allUpdatedTargets.addAll(targetsToBeAdded);
//		 4. Always recalculate courseCode when targets change
        String newCode = generateOrRegenerateCode(savedCourse, allUpdatedTargets);
        savedCourse.setCourseCode(newCode);
//		save the course code while creating target
        courseRepo.save(savedCourse);
        courseTargetRepo.saveAll(targetsToBeAdded);
		return view(savedCourse, (allUpdatedTargets.stream().map(CourseTarget::getCurriculumVersionId).collect(Collectors.toSet())).stream().toList());
	}
	
	@Override
	@Transactional
	public CourseTargetView updateTarget(UUID courseId, Requests.CourseTarget req) {
		
		Course savedCourse = active(courseId);
//		 1. Lifecycle lock: prevent structural changes to live/archived/in review courses
		if(!checkCourseEditable(savedCourse))
			throw new Conflict("Cannot modify target curriculum list of a " + savedCourse.getStatus() + " course.");
		
		if (req == null || req.curriculumVersionIds().isEmpty()) {
			throw new Conflict("Target curriculum must not be empty for given course:"+courseId);
		}
//		Temporary solution to avoid duplicate curriculum versions in request = add all in a Set to remove duplicates in request
//		do not perform duplicate check against db.
		Set<UUID> curriculumVersionIds = new LinkedHashSet<>(req.curriculumVersionIds());
//		 2. Enforce max course target per course but this time from updated course target in request. 
//		Update will considered as fresh new targets. Targets to "toInsert" or to "toDelete" will be created based on request target.
	    if (curriculumVersionIds.size() > maxTargetsPerCourse) {
	        throw new Conflict(
	                "Adding this curriculum exceeds the maximum limit of " + maxTargetsPerCourse + " targets per course.");
	    }
	    checkCurriculumVersionExistInCatalog(curriculumVersionIds);
	    List<CourseTarget> allUpdatedTargets = addUpdatedTarget(savedCourse, curriculumVersionIds);
		
		// 4. Always recalculate courseCode when targets change
        String newCode = generateOrRegenerateCode(savedCourse, allUpdatedTargets);
        savedCourse.setCourseCode(newCode);
        courseRepo.save(savedCourse);
		return view(savedCourse, curriculumVersionIds.stream().toList());
	}

	@Transactional(readOnly = true)
	public List<Responses.CourseTargetView> getAllCourseTarget() {
		return courseRepo.findAllByDeletedFalse().stream().map(c -> view(c,
				courseTargetRepo.findAllByCourseId(c.getId()).stream().map(CourseTarget::getCurriculumVersionId).toList()))
				.toList();
	}

	@Transactional(readOnly = true)
	public Responses.CourseTargetView getCourseTarget(UUID id) {
		
		Course course = active(id);
		return view(course, courseTargetRepo.findAllByCourseId(id).stream().map(CourseTarget::getCurriculumVersionId).toList());
	}

	@Transactional
	public void delete(UUID id) {
		
		Course course = active(id);
		if (course.getStatus() == Enums.CourseStatus.PUBLISHED)
			throw new Conflict("Archive the course before deletion");
		course.setDeleted(true);
		log.debug("Course " + id + " soft deleted.");
		courseRepo.save(course);
	}
	
	@Transactional
	public Responses.CourseTargetView submitToReview(UUID id) {
		
		Course course = active(id);
		if(!checkCourseEditable(course))
			throw new Conflict("Cannot modify to a " + course.getStatus() + " course.");

		performPreReviewAndPublishValidation(course);
		course.setStatus(Enums.CourseStatus.READY_FOR_REVIEW);
		return getCourseTarget(id);
	}

	@Transactional
	public Responses.CourseTargetView publish(UUID id) {
		
		Course course = active(id);
		if (course.getStatus() == Enums.CourseStatus.PUBLISHED)
			throw new Conflict("Course is already published");
		if (course.getStatus() != Enums.CourseStatus.READY_FOR_REVIEW)
			throw new Conflict("Submit the course for reviewing before publishing it");
		performPreReviewAndPublishValidation(course);
		course.setStatus(Enums.CourseStatus.PUBLISHED);
		return getCourseTarget(id);
	}
	
	@Transactional
	public Responses.CourseTargetView archive(UUID id) {

		Course course = active(id);
		course.setStatus(Enums.CourseStatus.ARCHIVED);
		return getCourseTarget(id);
	}

	public Course active(UUID id) {

		return courseRepo.findByIdAndDeletedFalse(id).orElseThrow(() -> new NotFound("Course not found: " + id));
	}
	
	public boolean checkCourseEditable(Course course) {
		boolean courseEditable = true;
		if (course.getStatus() == Enums.CourseStatus.PUBLISHED || 
				course.getStatus() == Enums.CourseStatus.READY_FOR_REVIEW ||
				course.getStatus() == Enums.CourseStatus.ARCHIVED) {
			courseEditable = false;
		}
		return courseEditable;
	}

	private static Course mapToCourse(Course course, Requests.CourseCreate req) {

		course.setCourseName(req.courseName().trim());
		if(req.courseDescription() != null)
			course.setCourseDescription(req.courseDescription().trim());
		else
			course.setCourseDescription(req.courseDescription());
		course.setDifficultyLevel(getDifficulytLevel(req.difficultyLevel()));
		course.setCourseType(getCourseType(req.courseType()));
		return course;
	}

	private void validateMaxCourseLimit() {
		if (courseRepo.countByStatus(Enums.CourseStatus.DRAFT) >= maxDraftCourses) {
	        throw new Conflict("Maximum limit of " + maxDraftCourses + " DRAFT courses reached. Publish or delete existing drafts first.");
	    }
	}
	
	private void validateMaxTargetLimit(UUID courseId) {
	    if (courseTargetRepo.countByCourseId(courseId) + 1 > maxTargetsPerCourse) {
	        throw new Conflict(
	                "Adding this curriculum exceeds the maximum limit of " + maxTargetsPerCourse + " targets per course.");
	    }
	}
	
	private void checkCurriculumVersionExistInCatalog(Set<UUID> curriculumVersionIds) {
		curriculumVersionIds.forEach(id -> {
			if (!catalogClient.curriculumVersionExists(id))
				throw new Invalid("Unknown curriculum version: " + id);
		});
	}
	
	private void validateDuplicateCourse(Course course, boolean updateCourseReq) {
		
		boolean isDuplicate = false;
		if(updateCourseReq) {
			isDuplicate = courseRepo.existsByCourseNameIgnoreCaseAndDifficultyLevelAndCourseTypeAndStatusNotAndIdNot(
		    		course.getCourseName(), course.getDifficultyLevel(), course.getCourseType(), Enums.CourseStatus.ARCHIVED, course.getId());
		}else{
			isDuplicate = courseRepo.existsByCourseNameIgnoreCaseAndDifficultyLevelAndCourseTypeAndStatusNot(
		    		course.getCourseName(), course.getDifficultyLevel(), course.getCourseType(), Enums.CourseStatus.ARCHIVED);
		}
		if(isDuplicate) {
			throw new Conflict(String.format(
	                "An active course named '%s', difficulty level '%s' and course type '%s' already exists.",
	                course.getCourseName(), course.getDifficultyLevel(), course.getCourseType()));
		}
	}
	

	private List<CourseTarget> addUpdatedTarget(Course savedCourse, Set<UUID> curriculumVersionIds) {

		List<CourseTarget> existingTargets = courseTargetRepo.findAllByCourseId(savedCourse.getId());
		Set<UUID> existingIds = existingTargets.stream().map(CourseTarget::getCurriculumVersionId).collect(Collectors.toSet());

		// 1. Delete only targets that were removed
		List<CourseTarget> toDelete = existingTargets.stream().filter(t -> !curriculumVersionIds.contains(t.getCurriculumVersionId())).toList();
		courseTargetRepo.deleteAll(toDelete);

		// 2. Insert only brand-new targets
		List<CourseTarget> toInsert = curriculumVersionIds.stream()
		        .filter(id -> !existingIds.contains(id))
		        .map(id -> new CourseTarget(savedCourse, id))
		        .toList();
		courseTargetRepo.saveAll(toInsert);

		// 3. Combine kept + new targets for courseCode generation
		List<CourseTarget> allUpdatedTargets = new ArrayList<>(existingTargets);
		allUpdatedTargets.removeAll(toDelete);
		allUpdatedTargets.addAll(toInsert);
		
		return allUpdatedTargets;
	}
	
	private String generateOrRegenerateCode(Course course, List<CourseTarget> targetCurriculums) {
		
		List<CourseTarget> targets = targetCurriculums;
//         Rule: Cannot generate a code if no targets are linked yet
        if (targets == null || targets.isEmpty()) {
            return null; 
        }

//         1. Fetch metadata for all linked curriculum_version_ids
        List<CurriculumMetadataResponse> metadataList = targets.stream()
                .map(t -> catalogClient.getCurriculumMetadata(t.getCurriculumVersionId()))
                .toList();

        
//         2. Determine Track (HYB if multiple targets/tracks, otherwise the single track e.g., BRD/COMP)
        String track = resolveTrack(metadataList);
        
//         3. Extract Grade & Subject (assuming consistent across targets, or taking primary)
        Integer gradeNo = metadataList.get(0).getGradeNumber();     // e.g., "06"
        String subject = metadataList.get(0).getSubjectAcronym(); // e.g., "MATH"
        
//         4. Map DifficultyLevel enum to code segment (BEGINNER -> FND, INTERMEDIATE -> INT, ADVANCED -> ADV)
        String level = getLevelCode(course.getDifficultyLevel().name());

        String prefix = String.format("CRS-%s-%s-%s-%s-", track, gradeNo, subject, level);
        log.info("Show prefix:"+prefix);

//         5. Avoid burning a new sequence number if the prefix hasn't changed!
        if (course.getCourseCode() != null && course.getCourseCode().startsWith(prefix)) {
            return course.getCourseCode();
        }

//         6. Query DB for highest existing sequence with this prefix and increment
        long nextSeq = courseRepo.countByCourseCodeStartingWith(prefix)+1;
        return prefix + String.format("%03d", nextSeq);
    }

    private String resolveTrack(List<CurriculumMetadataResponse> metadataList) {
    	// e.g., "BRD" or "COMP or "HYB"
        long distinctTracks = metadataList.stream().map(CurriculumMetadataResponse::getProgramCategory).distinct().count();
        return distinctTracks > 1 ? "HYB" : buildProgramTrack(metadataList.get(0).getProgramCategory());
    }
    
	private static String buildProgramTrack(String programCategory) {

		String trackCode = switch (programCategory.toUpperCase()) {
		case "BOARD" -> "BRD";
		case "COMPETITIVE" -> "CMP";
		default -> throw new Invalid("Unknown/unsupported program category: " + programCategory.toUpperCase());
		};

		return trackCode;
	}
	
	private static String getLevelCode(String level) {

		String levelCode = switch (level.toUpperCase()) {
		case "BEGINNER" -> "BEG";
		case "INTERMEDIATE" -> "INT";
		case "ADVANCED" -> "ADV";
		default -> throw new Invalid("Unknown/unsupported difficulty Level: " + level);
		};
		
		return levelCode;

	}

	private void performPreReviewAndPublishValidation(Course course) {
		
		List<CourseModule> modules = moduleRepo.findAllByCourseId(course.getId());
		boolean lessonExists = hasLessonsForModules(modules);
		if (courseTargetRepo.findAllByCourseId(course.getId()).isEmpty())
			throw new Invalid("At least one curriculum target is required");
		if (course.getStatus() == Enums.CourseStatus.ARCHIVED)
			throw new Conflict("Archived course cannot be submit");
		if (modules.isEmpty())
			throw new Conflict("At least one module is required before submit");
		if (!lessonExists)
			throw new Conflict("At least one lesson is required before submit");
	}
	
	@Transactional(readOnly = true)
    private boolean hasLessonsForModules(List<CourseModule> modules) {
        if (modules == null || modules.isEmpty()) {
            return false;
        }
        return lessonRepo.existsByModuleIn(modules);
    }

	private Responses.CourseTargetView view(Course course, List<UUID> ids) {

		return new Responses.CourseTargetView(course.getId(), course.getCourseCode(), course.getCourseName(), course.getCourseDescription(),
				course.getDifficultyLevel(), course.getCourseType(), course.getStatus(), course.getVersion(), ids);
	}

	private static CourseDifficultyLevel getDifficulytLevel(Enums.CourseDifficultyLevel level) {

		if (level == Enums.CourseDifficultyLevel.BEGINNER)
			return Enums.CourseDifficultyLevel.BEGINNER;
		else if (level == Enums.CourseDifficultyLevel.INTERMEDIATE)
			return Enums.CourseDifficultyLevel.INTERMEDIATE;
		else if (level == Enums.CourseDifficultyLevel.ADVANCED)
			return Enums.CourseDifficultyLevel.ADVANCED;
		else
			throw new Invalid("Unknown/unsupported difficulty Level: " + level);
	}

	private static CourseType getCourseType(Enums.CourseType type) {

		if (type == Enums.CourseType.FOUNDATION)
			return Enums.CourseType.FOUNDATION;
		else if (type == Enums.CourseType.REGULAR)
			return Enums.CourseType.REGULAR;
		else if (type == Enums.CourseType.CRASHCOURSE)
			return Enums.CourseType.CRASHCOURSE;
		else
			throw new Invalid("Unknown/unsupported course type: " + type);

	}

	
}