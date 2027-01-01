package com.primus.catalog.mapper;

import com.primus.catalog.dto.CurriculumTopicRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.CurriculumTopic;

public class CurriculumTopicMapper {
	
	public static CurriculumTopic mapToCurriculumTopic(CurriculumTopicRequest req) {
		
		CurriculumTopic topic = new CurriculumTopic();
		
		topic.setCurriculumVersionId(req.curriculumVersionId());
		topic.setTopicId(req.topicId());
		topic.setDisplayOrder(req.displayOrder());
		topic.setDescription(req.description());
		// curriculum_topic.status is NOT NULL in the schema; default to DRAFT when
		// the caller does not supply an explicit status.
		topic.setStatus(req.status() != null ? req.status() : CatalogStatus.DRAFT);
		
		return topic;
	}
	
	public static CurriculumTopic copy(CurriculumTopic oldTopic, CurriculumTopicRequest req) {
		CurriculumTopic topic = new CurriculumTopic();
		topic.setId(oldTopic.getId());
		topic.setCurriculumVersionId(req.curriculumVersionId());
		topic.setTopicId(req.topicId());
		topic.setDisplayOrder(req.displayOrder());
		topic.setDescription(req.description());
		topic.setStatus(oldTopic.getStatus());
		
		return topic;
	}

}
