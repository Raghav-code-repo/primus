package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.CurriculumSubtopicRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.CurriculumSubtopic;
import com.primus.catalog.entity.CurriculumTopic;
import com.primus.catalog.entity.CurriculumVersion;
import com.primus.catalog.entity.CurriculumVersionStatus;
import com.primus.catalog.entity.Subtopic;
import com.primus.catalog.exception.AcademicException;
import com.primus.catalog.mapper.CurriculumSubtopicMapper;
import com.primus.catalog.repository.CurriculumSubtopicRepository;
import com.primus.catalog.repository.CurriculumTopicRepository;
import com.primus.catalog.repository.CurriculumVersionRepository;
import com.primus.catalog.repository.SubtopicRepository;
import com.primus.catalog.service.CurriculumSubtopicService;

@Service
public class CurriculumSubtopicServiceImpl implements CurriculumSubtopicService {

	private static final Logger log = LoggerFactory.getLogger(CurriculumSubtopicServiceImpl.class);
	private final CurriculumSubtopicRepository repo;
	private final CurriculumVersionRepository curriculumVersionRepo;
	private final CurriculumTopicRepository curriculumTopicRepo;
	private final SubtopicRepository subtopicRepo;
	
	
	public CurriculumSubtopicServiceImpl(CurriculumSubtopicRepository repo, CurriculumVersionRepository curriculumVersionRepo,
			CurriculumTopicRepository curriculumTopicRepo, SubtopicRepository subtopicRepo) {
		this.repo = repo;
		this.curriculumVersionRepo = curriculumVersionRepo;
		this.curriculumTopicRepo = curriculumTopicRepo;
		this.subtopicRepo = subtopicRepo;
	}

	@Override
	public List<CurriculumSubtopic> getAllCurriculumSubtopics() {
		List<CurriculumSubtopic> curriculumSubtopics = repo.findAll();
        return curriculumSubtopics;
	}

	@Override
	public CurriculumSubtopic getCurriculumSubtopicById(UUID id) {
		CurriculumSubtopic curriculumSubtopic = repo.findById(id).orElseThrow(() -> AcademicException.missing("Curriculum Subtopic not found: " + id));
        return curriculumSubtopic;
	}

	@Override
	public CurriculumSubtopic createCurriculumSubtopic(CurriculumSubtopicRequest req) {
		validate(req);
		Subtopic subtopic = subtopicRepo.findById(req.subtopicId()).orElseThrow(() -> AcademicException.missing("Subtopic not found: " + req.subtopicId()));
		if (subtopic.getStatus() != CatalogStatus.ACTIVE) {
            throw AcademicException.conflict("This subtopic:"+req.subtopicId() +" is not available to link it to any curriculum topic");
        }
		
		if(repo.existsByCurriculumTopicIdAndSubtopicId(req.curriculumTopicId(), req.subtopicId())) {
			throw AcademicException.conflict("This subtopic:"+req.subtopicId() +" is already linked to given topic:"+req.curriculumTopicId());
		}
		
		CurriculumSubtopic curriculumSubtopic = CurriculumSubtopicMapper.mapToCurriculumSubtopic(req);
		CurriculumSubtopic savedCurriculumSubtopic = repo.save(curriculumSubtopic);
		return savedCurriculumSubtopic;
	}

	@Override
	public CurriculumSubtopic updateCurriculumSubtopic(UUID id, CurriculumSubtopicRequest updatedCurrSubtopicReq) {
//		write validation logic to check if topic to be udpated already exist/topic exists for this syllabus or any other business logic here
		validate(updatedCurrSubtopicReq);
		CurriculumSubtopic oldCurriculumTopic = getCurriculumSubtopicById(id);
		// 1. Prevent Subtopic to assign to any Curriculum Version/syllabus/Curriculum Topic if it is not ACTIVE or in DRAFT stage
		Subtopic targetSubtopic = subtopicRepo.findById(updatedCurrSubtopicReq.subtopicId()).orElseThrow(() -> AcademicException.missing("Subtopic not found: " + updatedCurrSubtopicReq.subtopicId()));
		if (targetSubtopic.getStatus() != CatalogStatus.ACTIVE) {
            throw AcademicException.conflict("This Subtopic:"+updatedCurrSubtopicReq.subtopicId() +" is not available to link it to any curriculum topic");
        }
		
		// 2. Prevent duplicate subtopic mapping for the same Curriculum topic
        if (repo.existsByCurriculumTopicIdAndSubtopicIdAndIdNot(updatedCurrSubtopicReq.curriculumTopicId(),updatedCurrSubtopicReq.subtopicId(), id)) {
            throw AcademicException.conflict(
                "SubTopic '" + updatedCurrSubtopicReq.subtopicId() + "' already exists under Topic " + updatedCurrSubtopicReq.curriculumTopicId() + "."
            );
        }
		
		
		CurriculumSubtopic updatedCurriculumTopic = CurriculumSubtopicMapper.copy(oldCurriculumTopic, updatedCurrSubtopicReq);
		updatedCurriculumTopic = repo.save(updatedCurriculumTopic);
		return updatedCurriculumTopic;
	}

	@Override
	public void deleteCurriculumSubtopic(UUID id) {
		String responseMesssage = null;
		CurriculumSubtopic curriculumSubtopic = getCurriculumSubtopicById(id);
		
		
		CurriculumTopic curriculumTopic = curriculumTopicRepo.findById(curriculumSubtopic.getCurriculumTopicId()).orElseThrow(() -> AcademicException.missing("Curriculum Version not found: " + curriculumSubtopic.getCurriculumTopicId()));
		CurriculumVersion currVersion = curriculumVersionRepo.findById(curriculumTopic.getCurriculumVersionId()).orElseThrow(() -> AcademicException.missing("Curriculum Version not found: " + curriculumTopic.getCurriculumVersionId()));
		if(currVersion.getStatus().name().equals(CurriculumVersionStatus.PUBLISHED.name())) {
			throw AcademicException.conflict("This syllabus:"+ curriculumTopic.getCurriculumVersionId() +", is already using this subtopic:"+curriculumSubtopic.getSubtopicId()+" and can not be deleted");
		}
		
		repo.deleteById(id);
		responseMesssage = "Curriculum Subtopic:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, curriculumSubtopic.getId());
		log.info(responseMesssage);

	}

	@Override
	public List<CurriculumSubtopic> findCurriculumSubtopicByCurriculumTopicId(UUID topiId) {
		List<CurriculumSubtopic> curriculumSubtopics = repo.findCurriculumSubtopicByCurriculumTopicId(topiId);
		return curriculumSubtopics;
	}
	
	private void validate(CurriculumSubtopicRequest req) {
		if (req.curriculumTopicId() != null && !curriculumTopicRepo.existsById(req.curriculumTopicId()))
			throw AcademicException.conflict("Unknown CurriculumTopic id: " + req.curriculumTopicId());
		if (req.subtopicId() != null && !subtopicRepo.existsById(req.subtopicId()))
			throw AcademicException.conflict("Unknown Subtopic id: " + req.subtopicId());
	}

}
