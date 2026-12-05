package com.primus.catalog.service;

import java.util.List;
import java.util.UUID;

import com.primus.catalog.dto.CurriculumSubtopicRequest;
import com.primus.catalog.entity.CurriculumSubtopic;

public interface CurriculumSubtopicService {

	List<CurriculumSubtopic> getAllCurriculumSubtopics();
	CurriculumSubtopic getCurriculumSubtopicById(UUID id);
	CurriculumSubtopic createCurriculumSubtopic(CurriculumSubtopicRequest req);
	CurriculumSubtopic updateCurriculumSubtopic(UUID id, CurriculumSubtopicRequest updatedCurrSubtopicReq);
	void deleteCurriculumSubtopic(UUID id);
	List<CurriculumSubtopic> findCurriculumSubtopicByCurriculumTopicId(UUID vId);
}
