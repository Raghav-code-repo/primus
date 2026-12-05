package com.primus.catalog.mapper;

import com.primus.catalog.dto.CurriculumSubtopicRequest;
import com.primus.catalog.entity.CurriculumSubtopic;

public class CurriculumSubtopicMapper {


	public static CurriculumSubtopic mapToCurriculumSubtopic(CurriculumSubtopicRequest req) {
		
		CurriculumSubtopic topic = new CurriculumSubtopic();
		
		topic.setCurriculumTopicId(req.curriculumTopicId());
		topic.setSubtopicId(req.subtopicId());
		topic.setDisplayOrder(req.displayOrder());
		
		return topic;
	}
	
	public static CurriculumSubtopic copy(CurriculumSubtopic oldSubtopic, CurriculumSubtopicRequest req) {
		CurriculumSubtopic topic = new CurriculumSubtopic();
		topic.setId(oldSubtopic.getId());
		topic.setCurriculumTopicId(req.curriculumTopicId());
		topic.setSubtopicId(req.subtopicId());
		topic.setDisplayOrder(req.displayOrder());
		
		return topic;
	}
}
