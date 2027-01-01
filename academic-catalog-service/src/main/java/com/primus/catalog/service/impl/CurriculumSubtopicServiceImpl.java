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
	public Page<CurriculumSubtopic> getAllCurriculumSubtopics(Pageable pageable) {
		Page<CurriculumSubtopic> curriculumSubtopics = repo.findAll(pageable);
        return curriculumSubtopics;
	}

	@Override
	public CurriculumSubtopic getCurriculumSubtopicById(UUID id) {
		CurriculumSubtopic curriculumSubtopic = repo.findById(id).orElseThrow(() -> AcademicException.missing("Curriculum Subtopic not found: " + id));
        return curriculumSubtopic;
	}

	@Override
	@Transactional
	public CurriculumSubtopic createCurriculumSubtopic(CurriculumSubtopicRequest req) {
		log.info("Creating curriculum subtopic mapping: curriculumTopicId={} subtopicId={} displayOrder={}",
				req.curriculumTopicId(), req.subtopicId(), req.displayOrder());
		if (req.status() != null && req.status() != CatalogStatus.DRAFT) {
			throw AcademicException.conflict("New subtopic mappings must be created as DRAFT and activated separately.");
		}
		validate(req);
		CurriculumTopic parentTopic = curriculumTopicRepo.findById(req.curriculumTopicId())
				.orElseThrow(() -> AcademicException.missing("Curriculum Topic not found: " + req.curriculumTopicId()));
		requireMutableVersion(parentTopic.getCurriculumVersionId());
		Subtopic subtopic = subtopicRepo.findById(req.subtopicId()).orElseThrow(() -> AcademicException.missing("Subtopic not found: " + req.subtopicId()));
		if (subtopic.getStatus() != CatalogStatus.ACTIVE) {
            throw AcademicException.conflict("This subtopic:"+req.subtopicId() +" is not available to link it to any curriculum topic");
        }
		
		// A curriculum subtopic can only be mapped under the curriculum topic whose
		// master topic is the parent of the master subtopic. Prevent orphaned mappings.
		CurriculumTopic curriculumTopic = curriculumTopicRepo.findById(req.curriculumTopicId())
				.orElseThrow(() -> AcademicException.missing("Curriculum Topic not found: " + req.curriculumTopicId()));
		if (!curriculumTopic.getTopicId().equals(subtopic.getTopicId())) {
			log.warn("Invalid parent-child mapping: curriculumTopicId={} (topicId={}) does not own subtopicId={} (topicId={})",
					req.curriculumTopicId(), curriculumTopic.getTopicId(), req.subtopicId(), subtopic.getTopicId());
			throw AcademicException.conflict(
				"Subtopic '" + req.subtopicId() + "' does not belong to Topic '" + curriculumTopic.getTopicId()
				+ "' of Curriculum Topic '" + req.curriculumTopicId() + "'."
			);
		}
		
		if(repo.existsByCurriculumTopicIdAndSubtopicId(req.curriculumTopicId(), req.subtopicId())) {
			log.warn("Duplicate curriculum subtopic mapping attempt: curriculumTopicId={} subtopicId={}",
					req.curriculumTopicId(), req.subtopicId());
			throw AcademicException.conflict("This subtopic:"+req.subtopicId() +" is already linked to given topic:"+req.curriculumTopicId());
		}
		
		CurriculumSubtopic curriculumSubtopic = CurriculumSubtopicMapper.mapToCurriculumSubtopic(req);
		CurriculumSubtopic savedCurriculumSubtopic = repo.save(curriculumSubtopic);
		log.info("Created curriculum subtopic mapping: id={} curriculumTopicId={} subtopicId={} displayOrder={}",
				savedCurriculumSubtopic.getId(), savedCurriculumSubtopic.getCurriculumTopicId(),
				savedCurriculumSubtopic.getSubtopicId(), savedCurriculumSubtopic.getDisplayOrder());
		return savedCurriculumSubtopic;
	}

	@Override
	@Transactional
	public CurriculumSubtopic updateCurriculumSubtopic(UUID id, CurriculumSubtopicRequest updatedCurrSubtopicReq) {
		log.info("Updating curriculum subtopic mapping: id={} curriculumTopicId={} subtopicId={} displayOrder={}",
				id, updatedCurrSubtopicReq.curriculumTopicId(), updatedCurrSubtopicReq.subtopicId(),
				updatedCurrSubtopicReq.displayOrder());
		validate(updatedCurrSubtopicReq);
		CurriculumSubtopic oldSubtopic = getCurriculumSubtopicById(id);
		CurriculumTopic oldParent = curriculumTopicRepo.findById(oldSubtopic.getCurriculumTopicId())
				.orElseThrow(() -> AcademicException.missing("Curriculum Topic not found: " + oldSubtopic.getCurriculumTopicId()));
		requireMutableVersion(oldParent.getCurriculumVersionId());
		if (!oldParent.getId().equals(updatedCurrSubtopicReq.curriculumTopicId())) {
			CurriculumTopic newParent = curriculumTopicRepo.findById(updatedCurrSubtopicReq.curriculumTopicId())
					.orElseThrow(() -> AcademicException.missing("Curriculum Topic not found: " + updatedCurrSubtopicReq.curriculumTopicId()));
			requireMutableVersion(newParent.getCurriculumVersionId());
		}
		if (updatedCurrSubtopicReq.status() != null && updatedCurrSubtopicReq.status() != oldSubtopic.getStatus()) {
			throw AcademicException.conflict("Cannot change the status of a subtopic mapping with PUT; use the activation endpoint.");
		}
		Subtopic targetSubtopic = subtopicRepo.findById(updatedCurrSubtopicReq.subtopicId()).orElseThrow(() -> AcademicException.missing("Subtopic not found: " + updatedCurrSubtopicReq.subtopicId()));
		if (targetSubtopic.getStatus() != CatalogStatus.ACTIVE) {
            throw AcademicException.conflict("This Subtopic:"+updatedCurrSubtopicReq.subtopicId() +" is not available to link it to any curriculum topic");
        }
		CurriculumTopic targetParent = curriculumTopicRepo.findById(updatedCurrSubtopicReq.curriculumTopicId()).orElseThrow(() -> AcademicException.missing("Curriculum Topic not found: " + updatedCurrSubtopicReq.curriculumTopicId()));
		if (!targetParent.getTopicId().equals(targetSubtopic.getTopicId())) {
			log.warn("Invalid parent-child move: curriculumTopicId={} (topicId={}) does not own subtopicId={} (topicId={})",
					updatedCurrSubtopicReq.curriculumTopicId(), targetParent.getTopicId(),
					updatedCurrSubtopicReq.subtopicId(), targetSubtopic.getTopicId());
			throw AcademicException.conflict(
				"Subtopic '" + updatedCurrSubtopicReq.subtopicId() + "' does not belong to Topic '"
				+ targetParent.getTopicId() + "' of Curriculum Topic '" + updatedCurrSubtopicReq.curriculumTopicId() + "'."
			);
		}
		if (repo.existsByCurriculumTopicIdAndSubtopicIdAndIdNot(updatedCurrSubtopicReq.curriculumTopicId(),updatedCurrSubtopicReq.subtopicId(), id)) {
            throw AcademicException.conflict(
                "SubTopic '" + updatedCurrSubtopicReq.subtopicId() + "' already exists under Topic " + updatedCurrSubtopicReq.curriculumTopicId() + "."
            );
        }
		
		CurriculumSubtopic updatedCurriculumTopic = CurriculumSubtopicMapper.copy(oldSubtopic, updatedCurrSubtopicReq);
		updatedCurriculumTopic = repo.save(updatedCurriculumTopic);
		log.info("Updated curriculum subtopic mapping: id={} displayOrder={}", updatedCurriculumTopic.getId(), updatedCurriculumTopic.getDisplayOrder());
		return updatedCurriculumTopic;
	}

	@Override
	@Transactional
	public void deleteCurriculumSubtopic(UUID id) {
		log.info("Deleting curriculum subtopic mapping: id={}", id);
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
	public Page<CurriculumSubtopic> findCurriculumSubtopicByCurriculumTopicId(UUID topicId, Pageable pageable) {
		Page<CurriculumSubtopic> curriculumSubtopics = repo.findCurriculumSubtopicByCurriculumTopicId(topicId, pageable);
		return curriculumSubtopics;
	}
	
	@Override
	@Transactional
	public CurriculumSubtopic activateCurriculumSubtopic(UUID id) {
		log.info("Activating curriculum subtopic mapping: id={}", id);
		CurriculumSubtopic curriculumSubtopic = getCurriculumSubtopicById(id);
		CurriculumTopic curriculumTopic = curriculumTopicRepo.findById(curriculumSubtopic.getCurriculumTopicId()).orElseThrow(() -> AcademicException.missing("Curriculum Topic not found: " + curriculumSubtopic.getCurriculumTopicId()));
		CurriculumVersion currVersion = curriculumVersionRepo.findById(curriculumTopic.getCurriculumVersionId()).orElseThrow(() -> AcademicException.missing("Curriculum Version not found: " + curriculumTopic.getCurriculumVersionId()));
		if(currVersion.getStatus() == CurriculumVersionStatus.PUBLISHED) {
			throw AcademicException.conflict("Cannot activate subtopic mapping in a PUBLISHED curriculum version: " + curriculumTopic.getCurriculumVersionId());
		}
		if (curriculumTopic.getStatus() != CatalogStatus.ACTIVE) {
			throw AcademicException.conflict("Cannot activate subtopic mapping until its parent topic mapping is ACTIVE: " + curriculumSubtopic.getCurriculumTopicId());
		}
		if (curriculumSubtopic.getStatus() == CatalogStatus.ACTIVE) {
			log.info("Curriculum subtopic mapping is already ACTIVE: id={}", id);
			return curriculumSubtopic;
		}
		curriculumSubtopic.setStatus(CatalogStatus.ACTIVE);
		CurriculumSubtopic activated = repo.save(curriculumSubtopic);
		log.info("Activated curriculum subtopic mapping: id={} status={}", activated.getId(), activated.getStatus());
		return activated;
	}

	private void requireMutableVersion(UUID versionId) {
		CurriculumVersion version = curriculumVersionRepo.findById(versionId).orElseThrow(() -> AcademicException.missing("Curriculum Version not found: " + versionId));
		if (version.getStatus() == CurriculumVersionStatus.PUBLISHED) {
			throw AcademicException.conflict("Cannot modify mappings in a PUBLISHED curriculum version: " + versionId);
		}
	}
	
	private void validate(CurriculumSubtopicRequest req) {
		if (req.curriculumTopicId() != null && !curriculumTopicRepo.existsById(req.curriculumTopicId()))
			throw AcademicException.conflict("Unknown CurriculumTopic id: " + req.curriculumTopicId());
		if (req.subtopicId() != null && !subtopicRepo.existsById(req.subtopicId()))
			throw AcademicException.conflict("Unknown Subtopic id: " + req.subtopicId());
	}

}