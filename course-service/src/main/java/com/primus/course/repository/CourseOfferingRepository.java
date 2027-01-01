package com.primus.course.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.course.entity.CourseOffering;
import com.primus.course.entity.Enums;

import java.time.LocalDate;
import java.util.*;

public interface CourseOfferingRepository extends JpaRepository<CourseOffering, UUID> {
	List<CourseOffering> findAllByCourseId(UUID courseId);

	Optional<CourseOffering> findByIdAndCourseId(UUID id, UUID courseId);

	boolean existsByCourseId(UUID courseId);
	
	boolean existsByOfferingCode(String offeringCode);
	
	long countByOfferingCodeStartingWith(String prefix);
	
	// 1. Duplicate check: blocks identical active offering name + start date on the same course
    boolean existsByCourseIdAndOfferingNameIgnoreCaseAndStartDateAndStatusNot(
            UUID courseId, String offeringName, LocalDate startDate, Enums.OfferingStatus excludedStatus);
    boolean existsByCourseIdAndOfferingNameIgnoreCaseAndStartDateAndStatusNotAndIdNot(
            UUID courseId, String offeringName, LocalDate startDate, Enums.OfferingStatus excludedStatus, UUID offeringId);

    // 2. Quota check: counts DRAFT and OPEN batches for a course
    long countByCourseIdAndStatusIn(UUID courseId, List<Enums.OfferingStatus> statuses);
}
