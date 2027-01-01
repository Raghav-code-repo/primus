package com.primus.catalog.mapper;

import com.primus.catalog.dto.CurriculumSubtopicRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.CurriculumSubtopic;

public class CurriculumSubtopicMapper {
	
	public static CurriculumSubtopic mapToCurriculumSubtopic(CurriculumSubtopicRequest req) {
		
		CurriculumSubtopic topic = new CurriculumSubtopic();
		
		topic.setCurriculumTopicId(req.curriculumTopicId());
		topic.setSubtopicId(req.subtopicId());
		topic.setDisplayOrder(req.displayOrder());
		topic.setDescription(req.description());
		// curriculum_subtopic.status is NOT NULL in the schema; default to DRAFT when
		// the caller does not supply an explicit status.
		topic.setStatus(req.status() != null ? req.status() : CatalogStatus.DRAFT);
		
		return topic;
	}
	
	public static CurriculumSubtopic copy(CurriculumSubtopic oldSubtopic, CurriculumSubtopicRequest req) {
		CurriculumSubtopic topic = new CurriculumSubtopic();
		topic.setId(oldSubtopic.getId());
		topic.setCurriculumTopicId(req.curriculumTopicId());
		topic.setSubtopicId(req.subtopicId());
		topic.setDisplayOrder(req.displayOrder());
		topic.setDescription(req.description());
		topic.setStatus(oldSubtopic.getStatus());
		
		return topic;
	}

}
