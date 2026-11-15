package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.TopicDto;
import com.primus.catalog.entity.Topic;
import com.primus.catalog.exception.ResourceNotFoundException;
import com.primus.catalog.exception.TopicInUseException;
import com.primus.catalog.mapper.TopicMapper;
import com.primus.catalog.repository.SubjectRepository;
import com.primus.catalog.repository.TopicRepository;
import com.primus.catalog.service.TopicService;

@Service
public class TopicServiceImpl implements TopicService {
	
	private static final Logger log = LoggerFactory.getLogger(TopicServiceImpl.class);
	private final TopicRepository topicRepository;
	private final SubjectRepository subjectRepository;
	
	public TopicServiceImpl(TopicRepository topicRepository, SubjectRepository subjectRepository) {
		super();
		this.topicRepository = topicRepository;
		this.subjectRepository = subjectRepository;
	}

	@Override
	public List<TopicDto> getAllTopics() {
		List<Topic> topics = topicRepository.findAll();
        return topics.stream()
                .map(TopicMapper::mapToTopicDto)
                .collect(Collectors.toList());
	}
	
	@Override
	public TopicDto getTopicById(Long id) {
		Topic topic = topicRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Topic not found: " + id));
        return TopicMapper.mapToTopicDto(topic);
	}
	
	@Override
	public TopicDto createTopic(TopicDto dto) {
		validate(dto);
		Topic topic = TopicMapper.mapToTopic(dto);
        Topic savedTopic = topicRepository.save(topic);
		return TopicMapper.mapToTopicDto(savedTopic);
	}

	@Override
	public TopicDto updateTopic(Long id, TopicDto updatedTopicDto) {
//		write validation logic to check if subject to be udpated already exist or any other business logic here
		validate(updatedTopicDto);
		TopicDto oldTopicDto = getTopicById(id);
		if(isTopicInUse(oldTopicDto))
			throw new TopicInUseException("Topic can not be updated because it is in use currently:" + id);
		Topic updatedTopic = TopicMapper.copy(oldTopicDto, updatedTopicDto);
		updatedTopic = topicRepository.save(updatedTopic);
		return TopicMapper.mapToTopicDto(updatedTopic);
	}

	@Override
	public void deleteTopic(Long id) {
		String responseMesssage = null;
		TopicDto topicDto = getTopicById(id);
		if(isTopicInUse(topicDto)) {
			responseMesssage = "Topic:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, topicDto.topicCode());
			log.info(responseMesssage);
			throw new TopicInUseException(responseMesssage);
		}else {
			topicRepository.deleteById(id);
			responseMesssage = "Topic:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, topicDto.topicCode());
			log.info(responseMesssage);
		}
		
	}

	@Override
	public TopicDto findTopicByCode(String code) {
		Topic topic = topicRepository.findTopicByTopicCode(code).orElseThrow(() -> new ResourceNotFoundException("Topic does not exist with name: " + code));
		return TopicMapper.mapToTopicDto(topic);
	}
	
	private void validate(TopicDto dto) {
		if (dto.subjectId() != null && !subjectRepository.existsById(dto.subjectId()))
			throw new IllegalArgumentException("Unknown Subject id: " + dto.subjectId());
	}
	
	private boolean isTopicInUse(TopicDto topicDto) {
		boolean isActive = false;
		if(topicDto.active()) {
			isActive = true;
		}
		return isActive;
	}
	
	

}
