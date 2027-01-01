package com.primus.course.repository;


import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.course.entity.ClassSession;
import com.primus.course.entity.Enums;

import java.util.*;

public interface ClassSessionRepository extends JpaRepository<ClassSession, UUID> {
	
	List<ClassSession> findByOfferingId(UUID offeringId);
	
	boolean existsByOfferingIdAndStatusNot(UUID offeringId, Enums.SessionStatus status);
	
	boolean existsByOfferingIdAndStatusIn(UUID offeringId, Collection<Enums.SessionStatus> statuses);
	
    boolean existsByOfferingIdAndStatus(UUID offeringId, Enums.SessionStatus status);
    
    void deleteByOfferingIdAndStatus(UUID offeringId, Enums.SessionStatus status);
	
	List<ClassSession> findByOfferingIdOrderBySessionDateAscStartTimeAsc(UUID offeringId);
	
	Optional<ClassSession> findByIdAndOfferingId(UUID sessionId, UUID offeringId);
}
