package com.primus.catalog.service;

import java.util.List;

import com.primus.catalog.dto.CreateTopicRequest;
import com.primus.catalog.entity.Topic;



public interface TopicService {
	
	List<Topic> getAllTopics();
	List<Topic> getTopicsBySubjectId(Long subjectId);
	Topic getTopicById(Long id);
	Topic createTopic(CreateTopicRequest req);
	Topic updateTopic(Long id, CreateTopicRequest updatedTopicReq);
	void deleteTopic(Long id);
	Topic findTopicByTopicCode(String code);
	Topic activateTopic(Long topicId);


}
