package com.primus.catalog.service;

import java.util.List;

import com.primus.catalog.dto.SubtopicDto;

public interface SubtopicService {
	
	List<SubtopicDto> getAllSubtopics();
	SubtopicDto getSubtopicById(Long id);
	SubtopicDto createSubtopic(SubtopicDto dto);
	SubtopicDto updateSubtopic(Long id, SubtopicDto updatedTopicDto);
	void deleteSubtopic(Long id);
	SubtopicDto findSubtopicByCode(String code);
}
