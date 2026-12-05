package com.primus.catalog.mapper;

import com.primus.catalog.dto.CreateSubtopicRequest;
import com.primus.catalog.entity.Subtopic;


public class SubtopicMapper {

	public static Subtopic mapToSubtopic(CreateSubtopicRequest req) {

		Subtopic subtopic = new Subtopic();
		subtopic.setTopicId(req.topicId());
		subtopic.setSubtopicName(req.subtopicName());
		subtopic.setSubtopicDescription(req.subtopicDescription());
		return subtopic;
	}

}
