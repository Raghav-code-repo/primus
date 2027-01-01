package com.primus.course.service;

import java.util.List;
import java.util.UUID;

import org.jspecify.annotations.Nullable;

import com.primus.course.dto.Requests.OfferingCreate;
import com.primus.course.dto.Requests.SessionCreate;
import com.primus.course.dto.Responses.OfferingView;
import com.primus.course.dto.Responses.SessionView;

import jakarta.validation.Valid;

public interface OfferingService {
	
	public OfferingView addOfferingToCourse(UUID courseId, OfferingCreate req);
	public OfferingView updateOffering(UUID courseId, UUID offeringId, OfferingCreate req);
	public List<OfferingView> getAllOfferingForCourse(UUID courseId);
	public OfferingView openEnrollment(UUID offeringId);
	public OfferingView startBatch(UUID offeringId);
	public void deleteOffering(UUID courseId, UUID offeringId);
	
	public List<SessionView> createClassSessions(UUID offeringId, SessionCreate req);
	public List<SessionView> regenerateClassSessions(UUID offeringId, @Valid SessionCreate req);
	public SessionView updateClassSession(UUID offeringId, UUID sessionId, SessionCreate req);
	public List<SessionView> getAllClassSession(UUID offeringId);
	public void deleteClassSession(UUID offeringId, UUID sessionId);
	

}
