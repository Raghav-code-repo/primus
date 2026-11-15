package com.primus.catalog.service;

import java.util.List;
import java.util.UUID;

import com.primus.catalog.dto.CurriculumTopicDto;

public interface CurriculumTopicService {
	
	List<CurriculumTopicDto> getAllCurriculumTopics();
	CurriculumTopicDto getCurriculumTopicById(UUID id);
	CurriculumTopicDto createCurriculumTopic(CurriculumTopicDto dto);
	CurriculumTopicDto updateCurriculumTopic(UUID id, CurriculumTopicDto dto);
	void deleteCurriculumTopic(UUID id);
	List<CurriculumTopicDto> findCurriculumTopicByCurriculumVersionId(UUID vId);

}
