package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.CurriculumTopicRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.CurriculumTopic;
import com.primus.catalog.entity.CurriculumVersion;
import com.primus.catalog.entity.CurriculumVersionStatus;
import com.primus.catalog.entity.Topic;
import com.primus.catalog.exception.AcademicException;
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
	public List<CurriculumTopic> getAllCurriculumTopics() {
		List<CurriculumTopic> curriculumTopics = repo.findAll();
        return curriculumTopics;
	}

	@Override
	public CurriculumTopic getCurriculumTopicById(UUID id) {
		CurriculumTopic curriculumTopic = repo.findById(id).orElseThrow(() -> AcademicException.missing("Curriculum Topic not found: " + id));
        return curriculumTopic;
	}

	@Override
	public CurriculumTopic createCurriculumTopic(CurriculumTopicRequest req) {
		validate(req);
		Topic topic = topicRepo.findById(req.topicId()).orElseThrow(() -> AcademicException.missing("Topic not found: " + req.topicId()));
		if (topic.getStatus() != CatalogStatus.ACTIVE) {
            throw AcademicException.conflict("This topic:"+req.topicId() +" is not available to link it to any syllabus");
        }
		if(repo.existsByCurriculumVersionIdAndTopicId(req.curriculumVersionId(), req.topicId())) {
			throw AcademicException.conflict("This topic:"+req.topicId() +" is already linked to given syllabus:"+req.curriculumVersionId());
		}
		
		CurriculumTopic curriculumTopic = CurriculumTopicMapper.mapToCurriculumTopic(req);
		CurriculumTopic savedCurriculumTopic = repo.save(curriculumTopic);
		return savedCurriculumTopic;
	}

	@Override
	public CurriculumTopic updateCurriculumTopic(UUID id, CurriculumTopicRequest updatedCurrTopicReq) {
//		write validation logic to check if topic to be udpated already exists for this syllabus or any other business logic here
		validate(updatedCurrTopicReq);
		CurriculumTopic oldCurriculumTopic = getCurriculumTopicById(id);
		// 1. Prevent topic to assign to any Curriculum Version/syllabus if it is not ACTIVE or in DRAFT stage
		Topic targetTopic = topicRepo.findById(updatedCurrTopicReq.topicId()).orElseThrow(() -> AcademicException.missing("Topic not found: " + updatedCurrTopicReq.topicId()));
		if (targetTopic.getStatus() != CatalogStatus.ACTIVE) {
            throw AcademicException.conflict("This topic:"+updatedCurrTopicReq.topicId() +" is not available to link it to any syllabus");
        }
		// 2. Prevent duplicate topic mapping for the same Curriculum Version/syllabus
        if (repo.existsByCurriculumVersionIdAndTopicIdAndIdNot(updatedCurrTopicReq.curriculumVersionId(),updatedCurrTopicReq.topicId(), id)) {
            throw AcademicException.conflict(
                "Topic '" + updatedCurrTopicReq.topicId() + "' already exists under Syllabus " + updatedCurrTopicReq.curriculumVersionId() + "."
            );
        }
        
		
		CurriculumTopic updatedCurriculumTopic = CurriculumTopicMapper.copy(oldCurriculumTopic, updatedCurrTopicReq);
		updatedCurriculumTopic = repo.save(updatedCurriculumTopic);
		return updatedCurriculumTopic;
	}

	@Override
	public void deleteCurriculumTopic(UUID id) {
		String responseMesssage = null;
		CurriculumTopic curriculumTopic = getCurriculumTopicById(id);
		CurriculumVersion currVersion = curriculumVersionRepo.findById(curriculumTopic.getCurriculumVersionId()).orElseThrow(() -> AcademicException.missing("Curriculum Version not found: " + curriculumTopic.getCurriculumVersionId()));
		if(currVersion.getStatus().name().equals(CurriculumVersionStatus.PUBLISHED.name())) {
			throw AcademicException.conflict("This syllabus:"+ curriculumTopic.getCurriculumVersionId() +", is already using this topic:"+curriculumTopic.getTopicId()+" and can not be deleted");
		}
		repo.deleteById(id);
		responseMesssage = "Curriculum Topic:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, curriculumTopic.getId());
		log.info(responseMesssage);
	}

	@Override
	public List<CurriculumTopic> findCurriculumTopicByCurriculumVersionId(UUID vId) {
		List<CurriculumTopic> curriculumTopics = repo.findCurriculumTopicByCurriculumVersionId(vId);
		return curriculumTopics;
	}
	
	private void validate(CurriculumTopicRequest req) {
		if (req.curriculumVersionId() != null && !curriculumVersionRepo.existsById(req.curriculumVersionId()))
			throw AcademicException.conflict("Unknown CurriculumVersion id: " + req.curriculumVersionId());
		if (req.topicId() != null && !topicRepo.existsById(req.topicId()))
			throw AcademicException.conflict("Unknown Topic id: " + req.topicId());
	}

}
