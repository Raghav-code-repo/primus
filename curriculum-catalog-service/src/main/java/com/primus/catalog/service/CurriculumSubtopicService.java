package com.primus.catalog.service;

import java.util.List;
import java.util.UUID;

import com.primus.catalog.dto.CurriculumSubtopicDto;

public interface CurriculumSubtopicService {

	List<CurriculumSubtopicDto> getAllCurriculumSubtopics();
	CurriculumSubtopicDto getCurriculumSubtopicById(UUID id);
	CurriculumSubtopicDto createCurriculumSubtopic(CurriculumSubtopicDto dto);
	CurriculumSubtopicDto updateCurriculumSubtopic(UUID id, CurriculumSubtopicDto updatedCurriculumTopicDto);
	void deleteCurriculumSubtopic(UUID id);
	List<CurriculumSubtopicDto> findCurriculumSubtopicByCurriculumTopicId(UUID vId);
}
