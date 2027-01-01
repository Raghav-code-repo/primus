package com.primus.course.service.impl;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.primus.course.client.AcademicCatalogClient;
import com.primus.course.dto.CurriculumMetadataResponse;
import com.primus.course.dto.Requests.OfferingCreate;
import com.primus.course.dto.Requests.SessionCreate;
import com.primus.course.dto.Responses.OfferingView;
import com.primus.course.dto.Responses.SessionView;
import com.primus.course.entity.ClassSession;
import com.primus.course.entity.Course;
import com.primus.course.entity.CourseLesson;
import com.primus.course.entity.CourseOffering;
import com.primus.course.entity.CourseTarget;
import com.primus.course.entity.Enums;
import com.primus.course.exception.ApiExceptions.Conflict;
import com.primus.course.exception.ApiExceptions.Invalid;
import com.primus.course.exception.ApiExceptions.NotFound;
import com.primus.course.repository.ClassSessionRepository;
import com.primus.course.repository.CourseLessonRepository;
import com.primus.course.repository.CourseOfferingRepository;
import com.primus.course.repository.CourseTargetRepository;
import com.primus.course.service.CourseService;
import com.primus.course.service.OfferingService;
import com.primus.course.util.CodeGeneratorUtil;

import jakarta.validation.Valid;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OfferingServiceImpl implements OfferingService {

	private static final Logger log = LoggerFactory.getLogger(OfferingServiceImpl.class);
	private final CourseService courseService;
	private final CourseTargetRepository courseTargetRepo;
	private final CourseOfferingRepository offeringRepo;
	private final CourseLessonRepository lessonRepo;
	private final ClassSessionRepository sessionRepo;
	private final AcademicCatalogClient catalogClient;
	
	@Value("${course.offering.max-active-per-course:5}")
	private int maxActiveOfferingsPerCourse;

	public OfferingServiceImpl(CourseService cs, CourseTargetRepository t, CourseOfferingRepository o, CourseLessonRepository l,
			ClassSessionRepository s, AcademicCatalogClient a) {
		this.courseService = cs;
		this.courseTargetRepo = t;
		this.offeringRepo = o;
		this.lessonRepo = l;
		this.sessionRepo = s;
		this.catalogClient = a;
	}
	
	@Override
	@Transactional
	public OfferingView addOfferingToCourse(UUID courseId, OfferingCreate req) {
		CourseOffering offering = new CourseOffering();
		mapToOffering(offering, req);
		Course course = courseService.active(courseId);
		List<CourseTarget> targets = courseTargetRepo.findAllByCourseId(courseId);
		validateOfferingInputs(course, targets, offering);
		checkDuplicateOfferings(course, offering, false);
	    limitCourseOfferings(course);

		offering.setCourse(course);
		offering.setCourseRevision(course.getVersion());
		
		String offeringCode = buildOfferingPrefix(targets, req.startDate(),req.batchType().name());
		if (offeringRepo.existsByOfferingCode(offeringCode))
			throw new Conflict("Offering code already exists");
		offering.setOfferingCode(offeringCode);
		CourseOffering courseOffering = offeringRepo.save(offering);
		return view(courseOffering);
	}

	@Override
	@Transactional
	public OfferingView updateOffering(UUID courseId, UUID offeringId, OfferingCreate req) {
	    CourseOffering existing = offeringRepo.findByIdAndCourseId(offeringId, courseId)
	            .orElseThrow(() -> new NotFound("CourseOffering " + offeringId + " not found for Course " + courseId));
	    if (existing.getStatus() == Enums.OfferingStatus.IN_PROGRESS || 
	    		existing.getStatus() == Enums.OfferingStatus.COMPLETED ||
	    		existing.getStatus() == Enums.OfferingStatus.CANCELLED)
			throw new Conflict("Offering " + offeringId + "  can not be modified");
	    Course course = courseService.active(courseId);
	    List<CourseTarget> targets = courseTargetRepo.findAllByCourseId(courseId);
	    mapToOffering(existing, req);
	    validateOfferingInputs(course, targets, existing);
	    checkDuplicateOfferings(course, existing, true);

	    // Keep offeringCode immutable once generated; update mutable fields
	    existing.setCourseRevision(course.getVersion());
	    CourseOffering courseOffering = offeringRepo.save(existing);
	    
	    return view(courseOffering);
	}

	@Override
	@Transactional(readOnly = true)
	public List<OfferingView> getAllOfferingForCourse(UUID courseId){
		List<CourseOffering> courseOfferings = offeringRepo.findAllByCourseId(courseId);
		List<OfferingView> courseOfferingsView = courseOfferings.stream().map(this::view).toList();
		return courseOfferingsView;
	}
	

	@Override
	@Transactional
	public OfferingView openEnrollment(UUID offeringId) {
		CourseOffering offering = offeringRepo.findById(offeringId).orElseThrow(() -> new NotFound("Offering not found with ID: " + offeringId));
		if (offering.getStatus() != Enums.OfferingStatus.DRAFT)
			throw new Conflict("This batch " + offeringId + "  can not be open for enrollment/registration");
		offering.setStatus(Enums.OfferingStatus.OPEN);
		return view(offering);
	}
	
	@Override
	@Transactional
	public OfferingView startBatch(UUID offeringId) {
		CourseOffering offering = offeringRepo.findById(offeringId).orElseThrow(() -> new NotFound("Offering not found with ID: " + offeringId));
		Course course = offering.getCourse();
		List<CourseTarget> targets = courseTargetRepo.findAllByCourseId(course.getId());
		performPreStartBatchValidation(course, offering, targets);
		
		List<ClassSession> sessions = sessionRepo.findByOfferingId(offeringId);
		if(sessions.isEmpty())
			throw new Conflict("There is no session assigned to this batch " + offeringId + " .Create session before starting a batch.");
		offering.setStatus(Enums.OfferingStatus.IN_PROGRESS);
		return view(offering);
	}
	
	
	@Override
	@Transactional
	public void deleteOffering(UUID courseId, UUID offeringId) {
	    CourseOffering existing = offeringRepo.findByIdAndCourseId(offeringId, courseId)
	            .orElseThrow(() -> new NotFound("CourseOffering " + offeringId + " not found for Course " + courseId));
	    if (existing.getStatus() == Enums.OfferingStatus.IN_PROGRESS || 
	    		existing.getStatus() == Enums.OfferingStatus.COMPLETED ||
	    		existing.getStatus() == Enums.OfferingStatus.OPEN)
			throw new Conflict("Offering " + offeringId + "  can not be modified.");
	    boolean hasActiveSessions = sessionRepo.existsByOfferingIdAndStatusIn(offeringId, List.of(Enums.SessionStatus.CANCELLED, Enums.SessionStatus.COMPLETED));
        if (hasActiveSessions) {
            throw new Conflict(
                    "Active class sessions already exist for offering " + offeringId +
                    ". Offering can not be deleted.");
        }
	    sessionRepo.deleteByOfferingIdAndStatus(offeringId, Enums.SessionStatus.SCHEDULED);
	    offeringRepo.delete(existing);
	    log.debug("CourseOffering " + offeringId + " deleted for Course " + courseId);
	}
	
	@Override
	@Transactional
	public List<SessionView> createClassSessions(UUID offeringId, SessionCreate req) {
	    CourseOffering offering = offeringRepo.findById(offeringId).orElseThrow(() -> new NotFound("CourseOffering not found with ID: " + offeringId));
	    Enums.SessionGenerationStrategy strategy = (req.sessionGenerationStrategy() != null)
	            ? req.sessionGenerationStrategy()
	            : Enums.SessionGenerationStrategy.SINGLE;

	 // Guard: Prevent duplicate bulk schedule generation for the same offering
	    if (strategy != Enums.SessionGenerationStrategy.SINGLE) {
	        boolean hasActiveSessions = sessionRepo.existsByOfferingIdAndStatusIn(offeringId, List.of(Enums.SessionStatus.CANCELLED, Enums.SessionStatus.COMPLETED));
	        if (hasActiveSessions) {
	            throw new Conflict(
	                    "Active class sessions already exist for offering " + offeringId +
	                    ". Use single-session mode for makeup classes or clear existing scheduled sessions first.");
	        }
	    }
	    
	    if(strategy != Enums.SessionGenerationStrategy.SINGLE  && !offering.getBatchType().name().equalsIgnoreCase(req.sessionGenerationStrategy().name())) 
	    	throw new Conflict(
                    "There is a mis-match between offering batch type :"+offering.getBatchType()+" and class session strategy :"+req.sessionGenerationStrategy());

	    validateSessionInputs(offering, req.firstClassDate(), req.lastClassDate(), req.startTime(), req.endTime());
	    List<LocalDate> targetDates = resolveSessionDates(req.firstClassDate(), req.lastClassDate(), strategy);
	    if (targetDates.isEmpty()) {
	        throw new Invalid("No valid session dates generated between " + req.firstClassDate() + " and " + req.lastClassDate());
	    }

	    List<ClassSession> sessionsToSave = new ArrayList<>();
	    int index = 1;
	    for (LocalDate sessionDate : targetDates) {
	    	CourseLesson lesson = null;
			if (req.lessonId() != null) {
				lesson = lessonRepo.findById(req.lessonId()).orElseThrow(() -> new NotFound("Lesson not found"));
				if (!lesson.getModule().getCourse().getId().equals(offering.getCourse().getId()))
					throw new Invalid("Lesson does not belong to the offering course");
			}
			
	    	String formattedTitle = (targetDates.size() > 1)
		                ? String.format("%s - Session %02d", req.title(), index++)
		                : req.title();
	    	 
	        ClassSession session = new ClassSession();
	        session.setOffering(offering);
	        session.setLesson(lesson);
	        session.setTitle(formattedTitle);
	        session.setSessionDate(sessionDate);
	        session.setSessionGenerationStrategy(strategy);
	        sessionsToSave.add(mapToSession(session, req));
	    }
	    List<ClassSession> savedSessions = sessionRepo.saveAll(sessionsToSave);
	    return savedSessions.stream()
				.map(s -> new SessionView(s.getId(), s.getTitle(), s.getSessionDate(), s.getStartTime(), s.getEndTime(),
						(s.getLesson() == null) ? null : s.getLesson().getId(),
					    s.getTeacherId(), s.getStatus()))
				.toList();
	}
	

	@Override
	@Transactional
	public List<SessionView> regenerateClassSessions(UUID offeringId, @Valid SessionCreate req) {
		 // 1. Verify the offering exists
	    if (!offeringRepo.existsById(offeringId)) {
	        throw new NotFound("Course Offering not found with ID: " + offeringId);
	    }

	    // 2. Safety check: Do not wipe out schedules if any classes are already COMPLETED
	    if (sessionRepo.existsByOfferingIdAndStatus(offeringId, Enums.SessionStatus.COMPLETED)) {
	        throw new Conflict(
	                "Cannot regenerate sessions for offering " + offeringId +
	                " because one or more sessions have already been marked COMPLETED.");
	    }

	    // 3. Delete all unstarted 'SCHEDULED' sessions for this offering
	    sessionRepo.deleteByOfferingIdAndStatus(offeringId, Enums.SessionStatus.SCHEDULED);

	    // Flush deletes to PostgreSQL immediately so unique/conflict checks don't see stale rows
	    sessionRepo.flush();

	    // 4. Reuse createClassSessions to validate dates, check teacher/room conflicts, and save new sessions
	    return createClassSessions(offeringId, req);
	}
	
	@Override
	@Transactional
	public SessionView updateClassSession(UUID offeringId, UUID sessionId, SessionCreate req) {
		ClassSession existing = sessionRepo.findByIdAndOfferingId(sessionId, offeringId).orElseThrow(() -> new NotFound("ClassSession " + sessionId + " not found for offering " + offeringId));
		CourseOffering offering = offeringRepo.findById(offeringId).orElseThrow(() -> new NotFound("CourseOffering not found with ID: " + offeringId));
		
	    validateSessionInputs(existing.getOffering(), req.firstClassDate(), req.lastClassDate(), req.startTime(), req.endTime());
	    LocalDate sessionDate = null;
	    if (req.sessionDate() != null) {
	        if (req.sessionDate().isBefore(req.firstClassDate()) || req.sessionDate().isAfter(req.lastClassDate())) {
	            throw new Conflict("sessionDate must fall within firstClassDate and lastClassDate.");
	        }
	        sessionDate = req.sessionDate();
	    }else {
	    	throw new Conflict("Session date must not be empty");
	    }
	    CourseLesson lesson = null;
		if (req.lessonId() != null) {
			lesson = lessonRepo.findById(req.lessonId()).orElseThrow(() -> new NotFound("Lesson not found"));
			if (!lesson.getModule().getCourse().getId().equals(offering.getCourse().getId()))
				throw new Invalid("Lesson does not belong to the offering course");
		}
        
        existing.setLesson(lesson);
        existing.setTitle(req.title());
        existing.setSessionDate(sessionDate);
        existing.setSessionGenerationStrategy(req.sessionGenerationStrategy());
        mapToSession(existing, req);
        
	    ClassSession udSession = sessionRepo.save(existing);
	    SessionView sessionView = new SessionView(udSession.getId(), udSession.getTitle(), udSession.getSessionDate(), udSession.getStartTime(), udSession.getEndTime(),
				(udSession.getLesson() == null) ? null : udSession.getLesson().getId(),
						udSession.getTeacherId(), udSession.getStatus());
	    return sessionView;
	}
	
	@Override
	@Transactional(readOnly = true)
	public List<SessionView> getAllClassSession(UUID offeringId) {
		
		if (!offeringRepo.existsById(offeringId))
			throw new NotFound("Offering not found");
		return sessionRepo.findByOfferingIdOrderBySessionDateAscStartTimeAsc(offeringId).stream()
				.map(s -> new SessionView(s.getId(), s.getTitle(), s.getSessionDate(), s.getStartTime(), s.getEndTime(),
						(s.getLesson() == null) ? null : s.getLesson().getId(),
					    s.getTeacherId(), s.getStatus()))
				.toList();
	}
	
	@Override
	@Transactional
	public void deleteClassSession(UUID offeringId, UUID sessionId) {
	    ClassSession existing = sessionRepo.findByIdAndOfferingId(sessionId, offeringId).orElseThrow(() -> new NotFound(
	                    "ClassSession " + sessionId + " not found for offering " + offeringId));
	    if(existing.getStatus() == Enums.SessionStatus.COMPLETED ||
	    		existing.getStatus() == Enums.SessionStatus.CANCELLED)
	    	throw new Conflict("Completed or Cancelled session can not be deleted.");
	    sessionRepo.delete(existing);
	    log.debug("Class session " + sessionId + " deleted for batch " + offeringId);
	}
	

	private void checkDuplicateOfferings(Course course, CourseOffering offering,  boolean updateOffering) {
		
		boolean isDuplicate = false;
		// Guard 1: Prevent duplicate active offering with same name & startDate for this course
		if(updateOffering) {
			isDuplicate = offeringRepo.existsByCourseIdAndOfferingNameIgnoreCaseAndStartDateAndStatusNotAndIdNot(
					offering.getCourse().getId(), offering.getOfferingName(), offering.getStartDate(), Enums.OfferingStatus.CANCELLED, offering.getId());
		}else {
			isDuplicate = offeringRepo.existsByCourseIdAndOfferingNameIgnoreCaseAndStartDateAndStatusNot(
					course.getId(), offering.getOfferingName(), offering.getStartDate(), Enums.OfferingStatus.CANCELLED);
		}
	    if (isDuplicate) {
	        throw new Conflict(String.format(
	                "An active offering named '%s' starting on %s already exists for this course.",
	                offering.getOfferingName(), offering.getStartDate()));
	    }
	}
	
	private void limitCourseOfferings(Course course) {
		// Guard 2: Enforce active offering quota per course to stop runaway creation
	    long activeCount = offeringRepo.countByCourseIdAndStatusIn(
	    		course.getId(), List.of(Enums.OfferingStatus.DRAFT, Enums.OfferingStatus.OPEN));
	    if (activeCount >= maxActiveOfferingsPerCourse) {
	        throw new Conflict(String.format(
	                "Maximum limit of %d active offerings reached for course '%s'. Complete or cancel an existing offering first.",
	                maxActiveOfferingsPerCourse, course.getCourseName()));
	    }
	}
	
	private void validateOfferingInputs(Course course, List<CourseTarget> targets, CourseOffering offering) {
		
		if (offering.getEndDate() != null && offering.getEndDate().isBefore(offering.getStartDate()))
			throw new Invalid("End date must be on or after start date");
		if (course.getStatus() != Enums.CourseStatus.PUBLISHED)
			throw new Conflict("Only published courses can have offerings");
		if(targets.isEmpty()) {
			throw new Conflict("Course must be mapped to at least one CurriculumVersion before creating an offering:"+offering.getCourse().getId());
		}
	}
	
	private static CourseOffering mapToOffering(CourseOffering offering, OfferingCreate req) {

		offering.setOfferingName(req.offeringName().trim());
	    offering.setStartDate(req.startDate());
	    offering.setEndDate(req.endDate());
	    offering.setMaxStudents(req.maxStudents());
	    offering.setDeliveryMode(req.deliveryMode());
	    offering.setBatchType(req.batchType());
		return offering;
	}
	

	private static ClassSession mapToSession(ClassSession session, SessionCreate req) {
		session.setFirstClassDate(req.firstClassDate());
		session.setLastClassDate(req.lastClassDate());
		session.setStartTime(req.startTime());
		session.setEndTime(req.endTime());
		session.setTeacherId(req.teacherId());
		
		
		return session;
	}

	private OfferingView view(CourseOffering offering) {
		
		return new OfferingView(offering.getId(), offering.getOfferingCode(), offering.getOfferingName(), offering.getStartDate(),
				offering.getEndDate(), offering.getDeliveryMode(),offering.getBatchType(), offering.getStatus());
	}
	
	private String buildOfferingPrefix(List<CourseTarget> targets, LocalDate startDate, String batchType) {

//      1. Fetch metadata for all linked curriculum_version_ids
		List<CurriculumMetadataResponse> metadataList = targets.stream()
				.map(t -> catalogClient.getCurriculumMetadata(t.getCurriculumVersionId())).toList();
		
//      2. Determine Track (HYB if multiple targets/tracks, otherwise the single track e.g., BRD/COMP)
		String track = resolveTrack(metadataList);
     
//      3. Extract Grade & Subject (assuming consistent across targets, or taking primary)
		Integer gradeNo = metadataList.get(0).getGradeNumber(); // e.g., "06"
		String subject = metadataList.get(0).getSubjectAcronym(); // e.g., "MATH"
		String prefix = CodeGeneratorUtil.buildOfferingPrefix(track, gradeNo, subject, startDate, batchType);
		long nextSeq = offeringRepo.countByOfferingCodeStartingWith(prefix)+1;
		String offeringCode = prefix + String.format("%02d", nextSeq);
		return offeringCode;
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
		default -> throw new Conflict("Unknown/unsupported program category: " + programCategory.toUpperCase());
		};

		return trackCode;
	}
	

	private void performPreStartBatchValidation(Course course, CourseOffering offering, List<CourseTarget> targets) {
		
		if (course.getStatus() != Enums.CourseStatus.PUBLISHED)
			throw new Conflict("Only published courses can have a batch");
		if(targets.isEmpty())
			throw new Conflict("Course must be mapped to at least one CurriculumVersion before starting a batch.");
		if (offering.getStatus() != Enums.OfferingStatus.OPEN)
			throw new Conflict("Open the batch for enrollment before starting a batch.");
	}
	
	private void validateSessionInputs(CourseOffering offering, LocalDate firstClassDate, LocalDate lastClassDate, 
			LocalTime startTime, LocalTime endTime) {

		if (lastClassDate.isBefore(firstClassDate)) {
			throw new Invalid("lastClassDate cannot be before firstClassDate.");
		}
		if (!endTime.isAfter(startTime)) {
			throw new Invalid("endTime must be after startTime.");
		}
		if (firstClassDate.isBefore(offering.getStartDate()) || lastClassDate.isAfter(offering.getEndDate())) {
			throw new Invalid(
					String.format("Class dates (%s to %s) must fall within the offering schedule (%s to %s).",
							firstClassDate, lastClassDate, offering.getStartDate(), offering.getEndDate()));
		}
	}
	
	private List<LocalDate> resolveSessionDates(
	        LocalDate firstClassDate,
	        LocalDate lastClassDate,
	        Enums.SessionGenerationStrategy strategy) {

	    if (strategy == Enums.SessionGenerationStrategy.SINGLE) {
	        return List.of(firstClassDate);
	    }

	    List<LocalDate> dates = new ArrayList<>();
	    LocalDate current = firstClassDate;

	    while (!current.isAfter(lastClassDate)) {
	        DayOfWeek day = current.getDayOfWeek();
	        boolean isWeekend = (day == DayOfWeek.SATURDAY || day == DayOfWeek.SUNDAY);

	        switch (strategy) {
	            case DAILY -> {
	                dates.add(current);
	                current = current.plusDays(1);
	            }
	            case WEEKDAY -> {
	                if (!isWeekend) dates.add(current);
	                current = current.plusDays(1);
	            }
	            case WEEKEND -> {
	                if (isWeekend) dates.add(current);
	                current = current.plusDays(1);
	            }
	            case ALTERNATE_DAY -> {
	                dates.add(current);
	                current = current.plusDays(2);
	            }
	            default -> current = current.plusDays(1);
	        }
	    }
	    return dates;
	}

}

