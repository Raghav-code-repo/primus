package com.primus.catalog.mapper;

import com.primus.catalog.dto.CurriculumSubtopicDto;
import com.primus.catalog.entity.CurriculumSubtopic;

public class CurriculumSubtopicMapper {

	public static CurriculumSubtopicDto mapToCurriculumSubtopicDto(CurriculumSubtopic subtopic) {
        return new CurriculumSubtopicDto(
        		subtopic.getId(),
        		subtopic.getCurriculumTopicId(),
        		subtopic.getSubtopicId(),
        		subtopic.getDisplayOrder()
        );
    }


	public static CurriculumSubtopic mapToCurriculumSubtopic(CurriculumSubtopicDto dto) {
		
		CurriculumSubtopic topic = new CurriculumSubtopic();
		
		topic.setCurriculumTopicId(dto.curriculumTopicId());
		topic.setSubtopicId(dto.subtopicId());
		topic.setDisplayOrder(dto.displayOrder());
		
		return topic;
	}
	
	public static CurriculumSubtopic copy(CurriculumSubtopicDto oldSubtopicDto, CurriculumSubtopicDto updatedSubtopicDto) {
		CurriculumSubtopic topic = new CurriculumSubtopic();
		topic.setId(oldSubtopicDto.id());
		topic.setCurriculumTopicId(updatedSubtopicDto.curriculumTopicId());
		topic.setSubtopicId(updatedSubtopicDto.subtopicId());
		topic.setDisplayOrder(updatedSubtopicDto.displayOrder());
		
		return topic;
	}
}
