package com.primus.catalog.mapper;

import com.primus.catalog.dto.CurriculumTopicDto;
import com.primus.catalog.entity.CurriculumTopic;

public class CurriculumTopicMapper {
	
	public static CurriculumTopicDto mapToCurriculumTopicDto(CurriculumTopic topic) {
        return new CurriculumTopicDto(
        		topic.getId(),
        		topic.getCurriculumVersionId(),
        		topic.getTopicId(),
        		topic.getDisplayOrder()
        );
    }


	public static CurriculumTopic mapToCurriculumTopic(CurriculumTopicDto dto) {
		
		CurriculumTopic topic = new CurriculumTopic();
		
		topic.setCurriculumVersionId(dto.curriculumVersionId());
		topic.setTopicId(dto.topicId());
		topic.setDisplayOrder(dto.displayOrder());
		
		return topic;
	}
	
	public static CurriculumTopic copy(CurriculumTopicDto oldTopicDto, CurriculumTopicDto updatedTopicDto) {
		CurriculumTopic topic = new CurriculumTopic();
		topic.setId(oldTopicDto.id());
		topic.setCurriculumVersionId(updatedTopicDto.curriculumVersionId());
		topic.setTopicId(updatedTopicDto.topicId());
		topic.setDisplayOrder(updatedTopicDto.displayOrder());
		
		return topic;
	}


}
