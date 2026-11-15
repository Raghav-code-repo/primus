package com.primus.catalog.mapper;

import com.primus.catalog.dto.SubtopicDto;
import com.primus.catalog.entity.Subtopic;


public class SubtopicMapper {

	public static Subtopic mapToSubtopic(SubtopicDto dto) {

		Subtopic subtopic = new Subtopic();
		subtopic.setId(dto.id());
		subtopic.setTopicId(dto.topicId());
		subtopic.setSubtopicCode(dto.subtopicCode());
		subtopic.setSubtopicName(dto.subtopicName());
		subtopic.setSubtopicDescription(dto.subtopicDescription());
		subtopic.setActive(dto.active());
		return subtopic;
	}

	public static SubtopicDto mapToSubtopicDto(Subtopic subtopic) {
		return new SubtopicDto(subtopic.getId(),
				subtopic.getTopicId(),
				subtopic.getSubtopicCode(),
				subtopic.getSubtopicName(),
				subtopic.getSubtopicDescription(),
				subtopic.getActive());
	}
	
	public static Subtopic copy(SubtopicDto oldSubtopicDto, SubtopicDto updatedSubtopicDto) {
		Subtopic subtopic = new Subtopic();
		subtopic.setId(oldSubtopicDto.id());
		subtopic.setTopicId(updatedSubtopicDto.topicId());
		subtopic.setSubtopicCode(updatedSubtopicDto.subtopicCode());
		subtopic.setSubtopicName(updatedSubtopicDto.subtopicName());
		subtopic.setSubtopicDescription(updatedSubtopicDto.subtopicDescription());
		subtopic.setActive(updatedSubtopicDto.active());
		return subtopic;
	}

}
