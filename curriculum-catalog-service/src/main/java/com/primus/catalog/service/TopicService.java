package com.primus.catalog.service;

import java.util.List;

import com.primus.catalog.dto.TopicDto;



public interface TopicService {
	
	List<TopicDto> getAllTopics();
	TopicDto getTopicById(Long id);
	TopicDto createTopic(TopicDto dto);
	TopicDto updateTopic(Long id, TopicDto updatedTopicDto);
	void deleteTopic(Long id);
	TopicDto findTopicByCode(String code);


}
