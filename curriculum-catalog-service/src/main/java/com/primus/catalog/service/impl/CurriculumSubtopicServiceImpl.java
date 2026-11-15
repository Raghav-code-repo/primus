package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.CurriculumSubtopicDto;
import com.primus.catalog.entity.CurriculumSubtopic;
import com.primus.catalog.exception.ResourceNotFoundException;
import com.primus.catalog.mapper.CurriculumSubtopicMapper;
import com.primus.catalog.repository.CurriculumSubtopicRepository;
import com.primus.catalog.repository.CurriculumTopicRepository;
import com.primus.catalog.repository.SubtopicRepository;
import com.primus.catalog.service.CurriculumSubtopicService;

@Service
public class CurriculumSubtopicServiceImpl implements CurriculumSubtopicService {

	private static final Logger log = LoggerFactory.getLogger(CurriculumSubtopicServiceImpl.class);
	private final CurriculumSubtopicRepository repo;
	private final CurriculumTopicRepository curriculumTopicRepo;
	private final SubtopicRepository subtopicRepo;
	
	
	public CurriculumSubtopicServiceImpl(CurriculumSubtopicRepository repo,
			CurriculumTopicRepository curriculumTopicRepo, SubtopicRepository subtopicRepo) {
		this.repo = repo;
		this.curriculumTopicRepo = curriculumTopicRepo;
		this.subtopicRepo = subtopicRepo;
	}

	@Override
	public List<CurriculumSubtopicDto> getAllCurriculumSubtopics() {
		List<CurriculumSubtopic> curriculumSubtopics = repo.findAll();
        return curriculumSubtopics.stream()
                .map(CurriculumSubtopicMapper::mapToCurriculumSubtopicDto)
                .collect(Collectors.toList());
	}

	@Override
	public CurriculumSubtopicDto getCurriculumSubtopicById(UUID id) {
		CurriculumSubtopic curriculumSubtopic = repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Curriculum Subtopic not found: " + id));
        return CurriculumSubtopicMapper.mapToCurriculumSubtopicDto(curriculumSubtopic);
	}

	@Override
	public CurriculumSubtopicDto createCurriculumSubtopic(CurriculumSubtopicDto dto) {
		validate(dto);
		CurriculumSubtopic curriculumSubtopic = CurriculumSubtopicMapper.mapToCurriculumSubtopic(dto);
		CurriculumSubtopic savedCurriculumSubtopic = repo.save(curriculumSubtopic);
		return CurriculumSubtopicMapper.mapToCurriculumSubtopicDto(savedCurriculumSubtopic);
	}

	@Override
	public CurriculumSubtopicDto updateCurriculumSubtopic(UUID id, CurriculumSubtopicDto updatedCurriculumTopicDto) {
//		write validation logic to check if topic to be udpated already exist/topic exists for this syllabus or any other business logic here
		validate(updatedCurriculumTopicDto);
		CurriculumSubtopicDto oldCurriculumTopicDto = getCurriculumSubtopicById(id);
		CurriculumSubtopic updatedCurriculumTopic = CurriculumSubtopicMapper.copy(oldCurriculumTopicDto, updatedCurriculumTopicDto);
		updatedCurriculumTopic = repo.save(updatedCurriculumTopic);
		return CurriculumSubtopicMapper.mapToCurriculumSubtopicDto(updatedCurriculumTopic);
	}

	@Override
	public void deleteCurriculumSubtopic(UUID id) {
		String responseMesssage = null;
		CurriculumSubtopicDto curriculumSubtopicDto = getCurriculumSubtopicById(id);
		repo.deleteById(id);
		responseMesssage = "Curriculum Subtopic:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, curriculumSubtopicDto.id());
		log.info(responseMesssage);

	}

	@Override
	public List<CurriculumSubtopicDto> findCurriculumSubtopicByCurriculumTopicId(UUID topiId) {
		List<CurriculumSubtopic> curriculumSubtopics = repo.findCurriculumSubtopicByCurriculumTopicId(topiId);
		return curriculumSubtopics.stream()
                .map(CurriculumSubtopicMapper::mapToCurriculumSubtopicDto)
                .collect(Collectors.toList());
	}
	
	private void validate(CurriculumSubtopicDto subtopicDto) {
		if (subtopicDto.curriculumTopicId() != null && !curriculumTopicRepo.existsById(subtopicDto.curriculumTopicId()))
			throw new IllegalArgumentException("Unknown CurriculumTopic id: " + subtopicDto.curriculumTopicId());
		if (subtopicDto.subtopicId() != null && !subtopicRepo.existsById(subtopicDto.subtopicId()))
			throw new IllegalArgumentException("Unknown Subtopic id: " + subtopicDto.subtopicId());
	}

}
