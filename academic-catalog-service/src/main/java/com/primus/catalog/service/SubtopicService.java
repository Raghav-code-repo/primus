package com.primus.catalog.service;

import java.util.List;

import com.primus.catalog.dto.CreateSubtopicRequest;
import com.primus.catalog.entity.Subtopic;

public interface SubtopicService {
	
	List<Subtopic> getAllSubtopics();
	List<Subtopic> getSubtopicsByTopicId(Long topicId);
	Subtopic getSubtopicById(Long id);
	Subtopic createSubtopic(CreateSubtopicRequest req);
	Subtopic updateSubtopic(Long id, CreateSubtopicRequest updatedSubtopicReq);
	void deleteSubtopic(Long id);
	Subtopic findSubtopicBySubtopicCode(String code);
	Subtopic activateSubtopic(Long subtopicId);
}
