package com.primus.catalog.service;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.primus.catalog.dto.CurriculumTopicRequest;
import com.primus.catalog.entity.CurriculumTopic;

public interface CurriculumTopicService {
	
	Page<CurriculumTopic> getAllCurriculumTopics(Pageable pageable);
	CurriculumTopic getCurriculumTopicById(UUID id);
	CurriculumTopic createCurriculumTopic(CurriculumTopicRequest req);
	CurriculumTopic updateCurriculumTopic(UUID id, CurriculumTopicRequest updatedCurrTopicReq);
	void deleteCurriculumTopic(UUID id);
	Page<CurriculumTopic> findCurriculumTopicByCurriculumVersionId(UUID vId, Pageable pageable);
	CurriculumTopic activateCurriculumTopic(UUID id);

}
