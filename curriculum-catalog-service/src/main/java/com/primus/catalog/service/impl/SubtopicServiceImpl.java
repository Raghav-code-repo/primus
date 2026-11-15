package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.SubtopicDto;
import com.primus.catalog.entity.Subtopic;
import com.primus.catalog.exception.ResourceNotFoundException;
import com.primus.catalog.exception.SubtopicInUseException;
import com.primus.catalog.mapper.SubtopicMapper;
import com.primus.catalog.repository.SubtopicRepository;
import com.primus.catalog.repository.TopicRepository;
import com.primus.catalog.service.SubtopicService;

@Service
public class SubtopicServiceImpl implements SubtopicService {

	private static final Logger log = LoggerFactory.getLogger(TopicServiceImpl.class);
	private final SubtopicRepository subtopicRepository;
	private final TopicRepository topicRepository;
	
	
	public SubtopicServiceImpl(SubtopicRepository subtopicRepository, TopicRepository topicRepository) {
		super();
		this.subtopicRepository = subtopicRepository;
		this.topicRepository = topicRepository;
	}

	@Override
	public List<SubtopicDto> getAllSubtopics() {
		List<Subtopic> subtopics = subtopicRepository.findAll();
        return subtopics.stream()
                .map(SubtopicMapper::mapToSubtopicDto)
                .collect(Collectors.toList());
	}
	
	@Override
	public SubtopicDto getSubtopicById(Long id) {
		Subtopic subtopic = subtopicRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("SubTopic does not exist with id: " + id));
        return SubtopicMapper.mapToSubtopicDto(subtopic);
	}
	
	@Override
	public SubtopicDto createSubtopic(SubtopicDto dto) {
		
		validate(dto);
		Subtopic subtopic = SubtopicMapper.mapToSubtopic(dto);
		Subtopic savedSubtopic = subtopicRepository.save(subtopic);
		return SubtopicMapper.mapToSubtopicDto(savedSubtopic);
	}

	@Override
	public SubtopicDto updateSubtopic(Long id, SubtopicDto updatedSubtopicDto) {
//		write validation logic to check if topic to be udpated already exist or any other business logic here
		validate(updatedSubtopicDto);
		SubtopicDto oldSubtopicDto = getSubtopicById(id);
		if(isSubtopicInUse(oldSubtopicDto))
			throw new SubtopicInUseException("Subtopic can not be updated because it is in use currently:" + id);
		Subtopic updatedSubtopic = SubtopicMapper.copy(oldSubtopicDto, updatedSubtopicDto);
		updatedSubtopic = subtopicRepository.save(updatedSubtopic);
		return SubtopicMapper.mapToSubtopicDto(updatedSubtopic);
	}

	@Override
	public void deleteSubtopic(Long id) {
		String responseMesssage = null;
		SubtopicDto subtopicDto = getSubtopicById(id);
		if(isSubtopicInUse(subtopicDto)) {
			responseMesssage = "Subtopic:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, subtopicDto.subtopicCode());
			log.info(responseMesssage);
			throw new SubtopicInUseException(responseMesssage);
		}else {
			subtopicRepository.deleteById(id);
			responseMesssage = "Subtopic:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, subtopicDto.subtopicCode());
			log.info(responseMesssage);
		}
		
	}

	@Override
	public SubtopicDto findSubtopicByCode(String code) {
		Subtopic subtopic = subtopicRepository.findSubtopicBySubtopicCode(code).orElseThrow(() -> new ResourceNotFoundException("Subtopic does not exist with name: " + code));
		return SubtopicMapper.mapToSubtopicDto(subtopic);
	}
	
	private void validate(SubtopicDto dto) {
		if (dto.topicId() != null && !topicRepository.existsById(dto.topicId()))
			throw new IllegalArgumentException("Unknown Topic id: " + dto.topicId());
	}
	
	private boolean isSubtopicInUse(SubtopicDto subtopicDto) {
		boolean isActive = false;
		if(subtopicDto.active()) {
			isActive = true;
		}
		return isActive;
	}

}
