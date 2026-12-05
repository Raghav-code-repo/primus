package com.primus.catalog.mapper;

import com.primus.catalog.dto.CreateTopicRequest;
import com.primus.catalog.entity.Topic;

public class TopicMapper {
	
	
	public static Topic mapToTopic(CreateTopicRequest req) {
		
		Topic topic = new Topic();
		topic.setSubjectId(req.subjectId());
		topic.setTopicName(req.topicName());
		topic.setTopicDescription(req.topicDescription());
		return topic;
	}

}
