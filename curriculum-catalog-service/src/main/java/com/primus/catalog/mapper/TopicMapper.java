package com.primus.catalog.mapper;

import com.primus.catalog.dto.TopicDto;
import com.primus.catalog.entity.Topic;

public class TopicMapper {
	
	
	public static Topic mapToTopic(TopicDto dto) {
		
		Topic topic = new Topic();
		topic.setId(dto.id());
		topic.setSubjectId(dto.subjectId());
		topic.setTopicCode(dto.topicCode());
		topic.setTopicName(dto.topicName());
		topic.setTopicDescription(dto.topicDescription());
		topic.setActive(dto.active());
		return topic;
	}

	public static TopicDto mapToTopicDto(Topic topic) {
		return new TopicDto(topic.getId(),
				topic.getSubjectId(),
				topic.getTopicCode(),
				topic.getTopicName(),
				topic.getTopicDescription(),
				topic.getActive());
	}
	
	public static Topic copy(TopicDto oldTopicDto, TopicDto updatedTopicDto) {
		Topic topic = new Topic();
		topic.setId(oldTopicDto.id());
		topic.setSubjectId(updatedTopicDto.subjectId());
		topic.setTopicCode(updatedTopicDto.topicCode());
		topic.setTopicName(updatedTopicDto.topicName());
		topic.setTopicDescription(updatedTopicDto.topicDescription());
		topic.setActive(updatedTopicDto.active());
		return topic;
	}


}
