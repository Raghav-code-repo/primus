package com.primus.catalog.service;

import java.util.List;
import java.util.UUID;

import com.primus.catalog.dto.CurriculumTopicRequest;
import com.primus.catalog.entity.CurriculumTopic;

public interface CurriculumTopicService {
	
	List<CurriculumTopic> getAllCurriculumTopics();
	CurriculumTopic getCurriculumTopicById(UUID id);
	CurriculumTopic createCurriculumTopic(CurriculumTopicRequest req);
	CurriculumTopic updateCurriculumTopic(UUID id, CurriculumTopicRequest updatedCurrTopicReq);
	void deleteCurriculumTopic(UUID id);
	List<CurriculumTopic> findCurriculumTopicByCurriculumVersionId(UUID vId);

}
