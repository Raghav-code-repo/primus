package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.primus.catalog.dto.CreateSubtopicRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.Subtopic;
import com.primus.catalog.entity.Topic;
import com.primus.catalog.exception.AcademicException;
import com.primus.catalog.mapper.SubtopicMapper;
import com.primus.catalog.repository.CurriculumSubtopicRepository;
import com.primus.catalog.repository.SubtopicRepository;
import com.primus.catalog.repository.TopicRepository;
import com.primus.catalog.service.SubtopicService;

@Service
public class SubtopicServiceImpl implements SubtopicService {

	private static final Logger log = LoggerFactory.getLogger(SubtopicServiceImpl.class);
	private final SubtopicRepository subtopicRepository;
	private final TopicRepository topicRepository;
	private final CurriculumSubtopicRepository currSubtopicRepository;
	
	
	public SubtopicServiceImpl(SubtopicRepository subtopicRepository, TopicRepository topicRepository, CurriculumSubtopicRepository currSubtopicRepository) {
		super();
		this.subtopicRepository = subtopicRepository;
		this.topicRepository = topicRepository;
		this.currSubtopicRepository = currSubtopicRepository;
	}

	@Override
	public List<Subtopic> getAllSubtopics() {
		List<Subtopic> subtopics = subtopicRepository.findAll();
        return subtopics;
	}
	
	@Override
	public List<Subtopic> getSubtopicsByTopicId(Long topicId) {
		log.info("Retrieving master subtopics for topicId={}", topicId);
		List<Subtopic> subtopics = subtopicRepository.findByTopicIdOrderBySubtopicNameAsc(topicId);
		log.info("Retrieved {} master subtopics for topicId={}", subtopics.size(), topicId);
		return subtopics;
	}
	@Override
	public Subtopic getSubtopicById(Long id) {
		Subtopic subtopic = subtopicRepository.findById(id).orElseThrow(() -> AcademicException.missing("SubTopic does not exist with id: " + id));
        return subtopic;
	}
	
	@Override
	@Transactional
	public Subtopic createSubtopic(CreateSubtopicRequest req) {
		
		validate(req);
		// Acquire pessimistic write lock on parent Topic to prevent concurrent sequence collisions
	    Topic parentTopic = topicRepository.findByIdWithLock(req.topicId()).orElseThrow(() -> AcademicException.missing("Topic not found: " + req.topicId()));

	    // 1. Prevent duplicate subtopic name within the same Topic
        if (subtopicRepository.existsByTopicIdAndSubtopicNameIgnoreCase(parentTopic.getId(), req.subtopicName())) {
            throw AcademicException.conflict(
                "A subtopic name '" + req.subtopicName() + "' already exists under the Topic " + parentTopic.getId() + "."
            );
        }
        
	    long nextSubSequence = subtopicRepository.countTotalSubtopicsByTopicId(req.topicId()) + 1;
	    if (nextSubSequence > 999) {
	        throw AcademicException.missing("Maximum subtopic limit (999) reached for topic " + parentTopic.getTopicCode());
	    }

	    // Output example: TOP-MATH-0014-SUB-001
	    String generatedCode = String.format("%s-SUB-%03d", parentTopic.getTopicCode(), nextSubSequence);
		Subtopic subtopic = SubtopicMapper.mapToSubtopic(req);
		subtopic.setSubtopicCode(generatedCode);
		Subtopic savedSubtopic = subtopicRepository.save(subtopic);
		return savedSubtopic;
	}

	@Override
	@Transactional
	public Subtopic updateSubtopic(Long subtopicId, CreateSubtopicRequest updatedSubtopicReq) {
//		write validation logic to check if topic to be udpated already exist or any other business logic here
		validate(updatedSubtopicReq);
		Subtopic subtopic = getSubtopicById(subtopicId);

        String sanitizedName = updatedSubtopicReq.subtopicName().trim();
        String sanitizedDesc = updatedSubtopicReq.subtopicDescription().trim();
        Long currentTopicId = subtopic.getTopicId();
        boolean topicChanged = !currentTopicId.equals(updatedSubtopicReq.topicId());

        Topic targetTopic = topicRepository.findById(subtopic.getTopicId()).orElseThrow(() -> AcademicException.missing("Topic not found: " + subtopic.getTopicId()));

        if (topicChanged) {
            // 2. Enforce DRAFT-only rule before moving to a different Topic or regenerating subtopicCode
            if (subtopic.getStatus() != CatalogStatus.DRAFT) {
                throw AcademicException.conflict(
                    "Cannot move Subtopic to another Topic or regenerate subtopicCode once status is " + subtopic.getStatus() + "."
                );
            }

            // 3. Block Topic move if already mapped to a Grade/Program syllabus (or Content Service)
            if (currSubtopicRepository.existsBySubtopicId(subtopicId)) {
                throw AcademicException.conflict(
                    "Cannot move Subtopic to another Topic because it is already mapped to a curriculum."
                );
            }

            // 4. Acquire pessimistic write lock on target Topic to guarantee unique sequential numbering
            targetTopic = topicRepository.findByIdWithLock(updatedSubtopicReq.topicId()).orElseThrow(() -> AcademicException.missing("Target Topic not found: " + updatedSubtopicReq.topicId()));

            if (targetTopic.getStatus() == CatalogStatus.ARCHIVED) {
                throw AcademicException.conflict("Cannot assign a Subtopic to an ARCHIVED Topic.");
            }

            // 5. Generate new subtopicCode under the target Topic (e.g., TOP-MATH-0018-SUB-001)
            long nextSubSequence = subtopicRepository.countTotalSubtopicsByTopicId(targetTopic.getId()) + 1;
            if (nextSubSequence > 999) {
                throw AcademicException.conflict(
                    "Maximum subtopic limit (999) reached for target topic " + targetTopic.getTopicCode()
                );
            }

            String regeneratedCode = String.format("%s-SUB-%03d", targetTopic.getTopicCode(), nextSubSequence);
            if (subtopicRepository.existsBySubtopicCode(regeneratedCode)) {
                throw AcademicException.conflict("Generated subtopicCode collision detected: " + regeneratedCode);
            }

            subtopic.setTopicId(targetTopic.getId());
            subtopic.setSubtopicCode(regeneratedCode);
        }
        
        // 6. Prevent duplicate subtopic names within the target Topic
        if (subtopicRepository.existsByTopicIdAndSubtopicNameIgnoreCaseAndIdNot(targetTopic.getId(), sanitizedName, subtopicId)) {
            throw AcademicException.conflict(
                "A subtopic titled '" + sanitizedName + "' already exists under Topic " + targetTopic.getId() + "."
            );
        }
		
     // 7. Cosmetic display name and description are safe even after activation
        subtopic.setSubtopicName(sanitizedName);
        subtopic.setSubtopicDescription(sanitizedDesc);
        Subtopic saved = subtopicRepository.save(subtopic);
        return saved;
	}

	@Override
	public void deleteSubtopic(Long id) {
		String responseMesssage = null;
		Subtopic subtopic = getSubtopicById(id);
		if(isSubtopicInUse(subtopic)) {
			responseMesssage = "Subtopic:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, subtopic.getSubtopicCode());
			log.info(responseMesssage);
			throw AcademicException.conflict(responseMesssage);
		}else {
			subtopicRepository.deleteById(id);
			responseMesssage = "Subtopic:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, subtopic.getSubtopicCode());
			log.info(responseMesssage);
		}
		
	}

	@Override
	public Subtopic findSubtopicBySubtopicCode(String code) {
		Subtopic subtopic = subtopicRepository.findSubtopicBySubtopicCode(code).orElseThrow(() -> AcademicException.conflict("Subtopic does not exist with name: " + code));
		return subtopic;
	}
	
	@Override
	public Subtopic activateSubtopic(Long subtopicId) {
		Subtopic subtopic = getSubtopicById(subtopicId);

        if (subtopic.getStatus() != CatalogStatus.DRAFT) {
            throw AcademicException.conflict("Only DRAFT subtopic can be activated.");
        }
        
        Topic parentTopic = topicRepository.findById(subtopic.getTopicId()).orElseThrow(() -> AcademicException.missing("Topic not found: " + subtopic.getTopicId()));
        
        if (parentTopic.getStatus() != CatalogStatus.ACTIVE) {
            throw AcademicException.conflict(
                "Cannot activate Subtopic while its parent Topic (" + subtopic.getTopicId() + ") is not ACTIVE."
            );
        }

        subtopic.setStatus(CatalogStatus.ACTIVE);
        return subtopicRepository.save(subtopic);
    }
	
	private void validate(CreateSubtopicRequest req) {
		if (req.topicId() != null && !topicRepository.existsById(req.topicId()))
			throw AcademicException.conflict("Topic not found with id: " + req.topicId());
	}
	
	private boolean isSubtopicInUse(Subtopic subtopic) {
		boolean isActive = false;
		if(subtopic.getStatus() != CatalogStatus.DRAFT) {
			isActive = true;
		}
		return isActive;
	}

}
