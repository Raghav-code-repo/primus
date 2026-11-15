package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.CurriculumTopicDto;
import com.primus.catalog.entity.CurriculumTopic;
import com.primus.catalog.exception.ResourceNotFoundException;
import com.primus.catalog.mapper.CurriculumTopicMapper;
import com.primus.catalog.repository.CurriculumTopicRepository;
import com.primus.catalog.repository.CurriculumVersionRepository;
import com.primus.catalog.repository.TopicRepository;
import com.primus.catalog.service.CurriculumTopicService;

@Service
public class CurriculumTopicServiceImpl implements CurriculumTopicService {

	private static final Logger log = LoggerFactory.getLogger(CurriculumTopicServiceImpl.class);
	private final CurriculumTopicRepository repo;
	private final CurriculumVersionRepository curriculumVersionRepo;
	private final TopicRepository topicRepo;

	public CurriculumTopicServiceImpl(CurriculumTopicRepository repo, CurriculumVersionRepository curriculumVersionRepo,
			TopicRepository topicRepo) {
		this.repo = repo;
		this.curriculumVersionRepo = curriculumVersionRepo;
		this.topicRepo = topicRepo;
	}
	
	@Override
	public List<CurriculumTopicDto> getAllCurriculumTopics() {
		List<CurriculumTopic> curriculumTopics = repo.findAll();
        return curriculumTopics.stream()
                .map(CurriculumTopicMapper::mapToCurriculumTopicDto)
                .collect(Collectors.toList());
	}

	@Override
	public CurriculumTopicDto getCurriculumTopicById(UUID id) {
		CurriculumTopic curriculumTopic = repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Curriculum Topic not found: " + id));
        return CurriculumTopicMapper.mapToCurriculumTopicDto(curriculumTopic);
	}

	@Override
	public CurriculumTopicDto createCurriculumTopic(CurriculumTopicDto dto) {
		validate(dto);
		CurriculumTopic curriculumTopic = CurriculumTopicMapper.mapToCurriculumTopic(dto);
		CurriculumTopic savedCurriculumTopic = repo.save(curriculumTopic);
		return CurriculumTopicMapper.mapToCurriculumTopicDto(savedCurriculumTopic);
	}

	@Override
	public CurriculumTopicDto updateCurriculumTopic(UUID id, CurriculumTopicDto updatedCurriculumTopicDto) {
//		write validation logic to check if topic to be udpated already exist/topic exists for this syllabus or any other business logic here
		validate(updatedCurriculumTopicDto);
		CurriculumTopicDto oldCurriculumTopicDto = getCurriculumTopicById(id);
		CurriculumTopic updatedCurriculumTopic = CurriculumTopicMapper.copy(oldCurriculumTopicDto, updatedCurriculumTopicDto);
		updatedCurriculumTopic = repo.save(updatedCurriculumTopic);
		return CurriculumTopicMapper.mapToCurriculumTopicDto(updatedCurriculumTopic);
	}

	@Override
	public void deleteCurriculumTopic(UUID id) {
		String responseMesssage = null;
		CurriculumTopicDto curriculumTopicDto = getCurriculumTopicById(id);
		repo.deleteById(id);
		responseMesssage = "Curriculum Topic:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, curriculumTopicDto.id());
		log.info(responseMesssage);
	}

	@Override
	public List<CurriculumTopicDto> findCurriculumTopicByCurriculumVersionId(UUID vId) {
		List<CurriculumTopic> curriculumTopics = repo.findCurriculumTopicByCurriculumVersionId(vId);
		return curriculumTopics.stream()
                .map(CurriculumTopicMapper::mapToCurriculumTopicDto)
                .collect(Collectors.toList());
	}
	
	private void validate(CurriculumTopicDto dto) {
		if (dto.curriculumVersionId() != null && !curriculumVersionRepo.existsById(dto.curriculumVersionId()))
			throw new IllegalArgumentException("Unknown CurriculumVersion id: " + dto.curriculumVersionId());
		if (dto.topicId() != null && !topicRepo.existsById(dto.topicId()))
			throw new IllegalArgumentException("Unknown Topic id: " + dto.topicId());
	}

}
