package com.primus.catalog.mapper;

import com.primus.catalog.dto.CurriculumTopicRequest;
import com.primus.catalog.entity.CurriculumTopic;

public class CurriculumTopicMapper {
	

	public static CurriculumTopic mapToCurriculumTopic(CurriculumTopicRequest req) {
		
		CurriculumTopic topic = new CurriculumTopic();
		
		topic.setCurriculumVersionId(req.curriculumVersionId());
		topic.setTopicId(req.topicId());
		topic.setDisplayOrder(req.displayOrder());
		
		return topic;
	}
	
	public static CurriculumTopic copy(CurriculumTopic oldTopic, CurriculumTopicRequest req) {
		CurriculumTopic topic = new CurriculumTopic();
		topic.setId(oldTopic.getId());
		topic.setCurriculumVersionId(req.curriculumVersionId());
		topic.setTopicId(req.topicId());
		topic.setDisplayOrder(req.displayOrder());
		
		return topic;
	}


}
