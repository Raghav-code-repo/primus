package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.primus.catalog.dto.CurriculumTopicRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.CurriculumTopic;
import com.primus.catalog.entity.CurriculumVersion;
import com.primus.catalog.entity.CurriculumVersionStatus;
import com.primus.catalog.entity.Topic;
import com.primus.catalog.exception.AcademicException;
import com.primus.catalog.mapper.CurriculumTopicMapper;
import com.primus.catalog.repository.CurriculumSubtopicRepository;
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
	private final CurriculumSubtopicRepository curriculumSubtopicRepo;

	public CurriculumTopicServiceImpl(CurriculumTopicRepository repo, CurriculumVersionRepository curriculumVersionRepo,
			TopicRepository topicRepo, CurriculumSubtopicRepository curriculumSubtopicRepo) {
		this.repo = repo;
		this.curriculumVersionRepo = curriculumVersionRepo;
		this.topicRepo = topicRepo;
		this.curriculumSubtopicRepo = curriculumSubtopicRepo;
	}
	
	@Override
	public Page<CurriculumTopic> getAllCurriculumTopics(Pageable pageable) {
		log.info("Retrieving all curriculum topic mappings");
		Page<CurriculumTopic> curriculumTopics = repo.findAll(pageable);
        return curriculumTopics;
	}

	@Override
	public CurriculumTopic getCurriculumTopicById(UUID id) {
		log.info("Retrieving curriculum topic mapping by id={}", id);
		CurriculumTopic curriculumTopic = repo.findById(id).orElseThrow(() -> AcademicException.missing("Curriculum Topic not found: " + id));
        return curriculumTopic;
	}

	@Override
	@Transactional
	public CurriculumTopic createCurriculumTopic(CurriculumTopicRequest req) {
		log.info("Creating curriculum topic mapping: curriculumVersionId={} topicId={} displayOrder={}",
				req.curriculumVersionId(), req.topicId(), req.displayOrder());
		if (req.status() != null && req.status() != CatalogStatus.DRAFT) {
			throw AcademicException.conflict("New topic mappings must be created as DRAFT and activated separately.");
		}
		validate(req);
		requireMutableVersion(req.curriculumVersionId());
		Topic topic = topicRepo.findById(req.topicId()).orElseThrow(() -> AcademicException.missing("Topic not found: " + req.topicId()));
		if (topic.getStatus() != CatalogStatus.ACTIVE) {
            throw AcademicException.conflict("This topic:"+req.topicId() +" is not available to link it to any syllabus");
        }
		if(repo.existsByCurriculumVersionIdAndTopicId(req.curriculumVersionId(), req.topicId())) {
			log.warn("Duplicate curriculum topic mapping attempt: curriculumVersionId={} topicId={}",
					req.curriculumVersionId(), req.topicId());
			throw AcademicException.conflict("This topic:"+req.topicId() +" is already linked to given syllabus:"+req.curriculumVersionId());
		}
		
		CurriculumTopic curriculumTopic = CurriculumTopicMapper.mapToCurriculumTopic(req);
		CurriculumTopic savedCurriculumTopic = repo.save(curriculumTopic);
		log.info("Created curriculum topic mapping: id={} curriculumVersionId={} topicId={} displayOrder={}",
				savedCurriculumTopic.getId(), savedCurriculumTopic.getCurriculumVersionId(),
				savedCurriculumTopic.getTopicId(), savedCurriculumTopic.getDisplayOrder());
		return savedCurriculumTopic;
	}

	@Override
	@Transactional
	public CurriculumTopic updateCurriculumTopic(UUID id, CurriculumTopicRequest updatedCurrTopicReq) {
		log.info("Updating curriculum topic mapping: id={} curriculumVersionId={} topicId={} displayOrder={}",
				id, updatedCurrTopicReq.curriculumVersionId(), updatedCurrTopicReq.topicId(), updatedCurrTopicReq.displayOrder());
		validate(updatedCurrTopicReq);
		CurriculumTopic oldCurriculumTopic = getCurriculumTopicById(id);
		requireMutableVersion(oldCurriculumTopic.getCurriculumVersionId());
		if (!oldCurriculumTopic.getCurriculumVersionId().equals(updatedCurrTopicReq.curriculumVersionId())) {
			requireMutableVersion(updatedCurrTopicReq.curriculumVersionId());
		}
		if (updatedCurrTopicReq.status() != null && updatedCurrTopicReq.status() != oldCurriculumTopic.getStatus()) {
			throw AcademicException.conflict("Cannot change the status of a topic mapping with PUT; use the activation endpoint.");
		}
		Topic targetTopic = topicRepo.findById(updatedCurrTopicReq.topicId()).orElseThrow(() -> AcademicException.missing("Topic not found: " + updatedCurrTopicReq.topicId()));
		if (targetTopic.getStatus() != CatalogStatus.ACTIVE) {
            throw AcademicException.conflict("This topic:"+updatedCurrTopicReq.topicId() +" is not available to link it to any syllabus");
        }
		if (repo.existsByCurriculumVersionIdAndTopicIdAndIdNot(updatedCurrTopicReq.curriculumVersionId(),updatedCurrTopicReq.topicId(), id)) {
            throw AcademicException.conflict(
                "Topic '" + updatedCurrTopicReq.topicId() + "' already exists under Syllabus " + updatedCurrTopicReq.curriculumVersionId() + "."
            );
        }
		
		CurriculumTopic updatedCurriculumTopic = CurriculumTopicMapper.copy(oldCurriculumTopic, updatedCurrTopicReq);
		updatedCurriculumTopic = repo.save(updatedCurriculumTopic);
		log.info("Updated curriculum topic mapping: id={} displayOrder={}", updatedCurriculumTopic.getId(), updatedCurriculumTopic.getDisplayOrder());
		return updatedCurriculumTopic;
	}

	@Override
	@Transactional
	public void deleteCurriculumTopic(UUID id) {
		CurriculumTopic curriculumTopic = getCurriculumTopicById(id);
		CurriculumVersion currVersion = curriculumVersionRepo.findById(curriculumTopic.getCurriculumVersionId()).orElseThrow(() -> AcademicException.missing("Curriculum Version not found: " + curriculumTopic.getCurriculumVersionId()));
		if(currVersion.getStatus().name().equals(CurriculumVersionStatus.PUBLISHED.name())) {
			throw AcademicException.conflict("This syllabus:"+ curriculumTopic.getCurriculumVersionId() +", is already using this topic:"+curriculumTopic.getTopicId()+" and can not be deleted");
		}
		// Remove child curriculum subtopic mappings first to preserve referential integrity.
		// Deleting the curriculum topic mapping must never delete the master Topic or Subtopic.
		int removedSubtopics = curriculumSubtopicRepo.deleteByCurriculumTopicId(id);
		log.info("Removing {} child curriculum subtopic mappings for curriculum topic id={}", removedSubtopics, id);
		repo.deleteById(id);
		String responseMesssage = "Curriculum Topic:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, curriculumTopic.getId());
		log.info(responseMesssage);
	}

	@Override
	public Page<CurriculumTopic> findCurriculumTopicByCurriculumVersionId(UUID vId, Pageable pageable) {
		Page<CurriculumTopic> curriculumTopics = repo.findCurriculumTopicByCurriculumVersionId(vId, pageable);
		return curriculumTopics;
	}
	
	@Override
	@Transactional
	public CurriculumTopic activateCurriculumTopic(UUID id) {
		log.info("Activating curriculum topic mapping: id={}", id);
		CurriculumTopic curriculumTopic = getCurriculumTopicById(id);
		CurriculumVersion currVersion = curriculumVersionRepo.findById(curriculumTopic.getCurriculumVersionId()).orElseThrow(() -> AcademicException.missing("Curriculum Version not found: " + curriculumTopic.getCurriculumVersionId()));
		if(currVersion.getStatus() == CurriculumVersionStatus.PUBLISHED) {
			throw AcademicException.conflict("Cannot activate topic mapping in a PUBLISHED curriculum version: " + curriculumTopic.getCurriculumVersionId());
		}
		if (curriculumTopic.getStatus() == CatalogStatus.ACTIVE) {
			log.info("Curriculum topic mapping is already ACTIVE: id={}", id);
			return curriculumTopic;
		}
		curriculumTopic.setStatus(CatalogStatus.ACTIVE);
		CurriculumTopic activated = repo.save(curriculumTopic);
		log.info("Activated curriculum topic mapping: id={} status={}", activated.getId(), activated.getStatus());
		return activated;
	}

	private CurriculumVersion requireMutableVersion(UUID versionId) {
		CurriculumVersion version = curriculumVersionRepo.findById(versionId).orElseThrow(() -> AcademicException.missing("Curriculum Version not found: " + versionId));
		if (version.getStatus() == CurriculumVersionStatus.PUBLISHED) {
			throw AcademicException.conflict("Cannot modify mappings in a PUBLISHED curriculum version: " + versionId);
		}
		return version;
	}
	
	private void validate(CurriculumTopicRequest req) {
		if (req.curriculumVersionId() != null && !curriculumVersionRepo.existsById(req.curriculumVersionId()))
			throw AcademicException.conflict("Unknown CurriculumVersion id: " + req.curriculumVersionId());
		if (req.topicId() != null && !topicRepo.existsById(req.topicId()))
			throw AcademicException.conflict("Unknown Topic id: " + req.topicId());
	}

}