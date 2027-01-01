package com.primus.catalog.service;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.primus.catalog.dto.CurriculumSubtopicRequest;
import com.primus.catalog.entity.CurriculumSubtopic;

public interface CurriculumSubtopicService {

	Page<CurriculumSubtopic> getAllCurriculumSubtopics(Pageable pageable);
	CurriculumSubtopic getCurriculumSubtopicById(UUID id);
	CurriculumSubtopic createCurriculumSubtopic(CurriculumSubtopicRequest req);
	CurriculumSubtopic updateCurriculumSubtopic(UUID id, CurriculumSubtopicRequest updatedCurrSubtopicReq);
	void deleteCurriculumSubtopic(UUID id);
	Page<CurriculumSubtopic> findCurriculumSubtopicByCurriculumTopicId(UUID vId, Pageable pageable);
	CurriculumSubtopic activateCurriculumSubtopic(UUID id);

}
