package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.CreateTopicRequest;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.Subject;
import com.primus.catalog.entity.Topic;
import com.primus.catalog.exception.AcademicException;
import com.primus.catalog.mapper.TopicMapper;
import com.primus.catalog.repository.CurriculumTopicRepository;
import com.primus.catalog.repository.SubjectRepository;
import com.primus.catalog.repository.SubtopicRepository;
import com.primus.catalog.repository.TopicRepository;
import com.primus.catalog.service.TopicService;

@Service
public class TopicServiceImpl implements TopicService {
	
	private static final Logger log = LoggerFactory.getLogger(TopicServiceImpl.class);
	private final TopicRepository topicRepository;
	private final SubtopicRepository subtopicRepository;
	private final SubjectRepository subjectRepository;
	private final CurriculumTopicRepository currTopicRepository;
	
	public TopicServiceImpl(TopicRepository topicRepository, SubtopicRepository subtopicRepository, SubjectRepository subjectRepository, CurriculumTopicRepository currTopicRepository) {
		super();
		this.topicRepository = topicRepository;
		this.subtopicRepository = subtopicRepository;
		this.subjectRepository = subjectRepository;
		this.currTopicRepository = currTopicRepository;
	}

	@Override
	public List<Topic> getAllTopics() {
		List<Topic> topics = topicRepository.findAll();
        return topics;
	}
	
	@Override
	public List<Topic> getTopicsBySubjectId(Long subjectId) {
		log.info("Retrieving master topics for subjectId={}", subjectId);
		List<Topic> topics = topicRepository.findBySubjectIdOrderByTopicNameAsc(subjectId);
		log.info("Retrieved {} master topics for subjectId={}", topics.size(), subjectId);
		return topics;
	}
	@Override
	public Topic getTopicById(Long id) {
		Topic topic = topicRepository.findById(id).orElseThrow(() -> AcademicException.missing("Topic not found: " + id));
        return topic;
	}
	
	@Override
	public Topic createTopic(CreateTopicRequest req) {
		validate(req);
		String generatedTopicCode = generateTopicCode(req);
		Topic topic = TopicMapper.mapToTopic(req);
		topic.setTopicCode(generatedTopicCode);
        Topic savedTopic = topicRepository.save(topic);
		return savedTopic;
	}

	@Override
	public Topic updateTopic(Long id, CreateTopicRequest updatedTopicReq) {
//		write validation logic to check if subject to be udpated already exist or any other business logic here
		validate(updatedTopicReq);
		Topic oldTopic = getTopicById(id);
		// 2. Resolve target Subject (supports lookup by subjectId)
        Subject targetSubject = resolveTargetSubject(oldTopic, updatedTopicReq);
        String sanitizedTopicName = updatedTopicReq.topicName().trim();
        String sanitizedTopicDesc = updatedTopicReq.topicDescription().trim();
        boolean subjectChanged = !oldTopic.getSubjectId().equals(targetSubject.getId());
        if (subjectChanged) {
            // 3. Enforce DRAFT-only rule for subject/topicCode mutations
            if (oldTopic.getStatus() != CatalogStatus.DRAFT) {
                throw AcademicException.conflict("Cannot change Subject or regenerate topicCode once Topic status is " + oldTopic.getStatus() + ".");
            }

            // 4. Block Subject change if child Subtopics already exist (prevents orphaned subtopic_code prefixes)
            if (subtopicRepository.existsByTopicId(id)) {
                throw AcademicException.conflict("Cannot change Subject because Subtopics already exist under this Topic. Delete child subtopics first.");
            }

            // 5. Block Subject change if already linked to a Grade/Program syllabus
            if (currTopicRepository.existsByTopicId(id)) {
                throw AcademicException.conflict("Cannot change Subject because this Topic is already mapped to a curriculum.");
            }

            // 6. Prevent assigning an ARCHIVED subject
            if (targetSubject.getStatus() == CatalogStatus.ARCHIVED) {
                throw AcademicException.conflict("Cannot assign a Topic to an ARCHIVED Subject.");
            }

            // 7. Preserve original 4-digit sequence suffix and regenerate canonical topicCode
            // Example: TOP-MATH-0014 -> TOP-PHYS-0014
            String existingSeqSuffix = oldTopic.getTopicCode().substring(oldTopic.getTopicCode().lastIndexOf('-') + 1);
            String regeneratedCode = String.format("TOP-%s-%s", targetSubject.getSubjectAcronym(), existingSeqSuffix);

            if (topicRepository.existsByTopicCode(regeneratedCode)) {
                throw AcademicException.conflict("Generated topicCode collision detected: " + regeneratedCode);
            }

            oldTopic.setSubjectId(targetSubject.getId());
            oldTopic.setTopicCode(regeneratedCode);
        }
        
     // 8. Prevent duplicate topic titles within the same Subject
        if (topicRepository.existsBySubjectIdAndTopicNameIgnoreCaseAndIdNot(targetSubject.getId(), sanitizedTopicName, id)) {
            throw AcademicException.conflict(
                "A topic name '" + sanitizedTopicName + "' already exists under Subject " + targetSubject.getSubjectCode() + "."
            );
        }

        // Cosmetic topic name update is permitted in both DRAFT and ACTIVE states
        oldTopic.setTopicName(sanitizedTopicName);
        oldTopic.setTopicDescription(sanitizedTopicDesc);

        return topicRepository.save(oldTopic);
	}

	@Override
	public void deleteTopic(Long id) {
		String responseMesssage = null;
		Topic topic = getTopicById(id);
		if(isTopicInUse(topic)) {
			responseMesssage = "Topic:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, topic.getTopicCode());
			log.info(responseMesssage);
			throw AcademicException.conflict(responseMesssage);
		}else {
			topicRepository.deleteById(id);
			responseMesssage = "Topic:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, topic.getTopicCode());
			log.info(responseMesssage);
		}
		
	}

	@Override
	public Topic findTopicByTopicCode(String code) {
		Topic topic = topicRepository.findTopicByTopicCode(code).orElseThrow(() -> AcademicException.conflict("Topic does not exist with name: " + code));
		return topic;
	}
	
	@Override
	public Topic activateTopic(Long topicId) {
        Topic topic = getTopicById(topicId);

        if (topic.getStatus() != CatalogStatus.DRAFT) {
            throw AcademicException.conflict("Only DRAFT topics can be activated.");
        }
        if (!subtopicRepository.existsByTopicId(topicId)) {
            throw AcademicException.conflict("Cannot activate a Topic that has no Subtopics.");
        }

        topic.setStatus(CatalogStatus.ACTIVE);
        return topicRepository.save(topic);
    }
	
	private Subject resolveTargetSubject(Topic currentTopic, CreateTopicRequest req) {
        if (req.subjectId() != null) {
            return subjectRepository.findById(req.subjectId()).orElseThrow(() -> AcademicException.missing("Subject not found with ID: " + req.subjectId()));
        }
        // If neither is provided, retain the existing Subject
        return subjectRepository.findById(currentTopic.getSubjectId()).orElseThrow(() -> AcademicException.missing("Subject not found with ID: " + currentTopic.getSubjectId()));
    }
	
	private String generateTopicCode(CreateTopicRequest req) {
	   
		Subject subject = subjectRepository.findById(req.subjectId()).orElseThrow(() -> AcademicException.missing("Subject not found with ID: " + req.subjectId()));
	    Long seq = topicRepository.getNextTopicSequence();
	    // Output: TOP-MATH-0014 (reusable across Grade 5, Grade 6, CBSE, NMTC)
	    String code = String.format("TOP-%s-%04d", subject.getSubjectAcronym(), seq);
	    return code;
	}
	
	private void validate(CreateTopicRequest req) {
		if (req.subjectId() != null && !subjectRepository.existsById(req.subjectId()))
			throw AcademicException.conflict("Subject not found with ID: " + req.subjectId());
	}
	
	private boolean isTopicInUse(Topic topic) {
		boolean isActive = false;
		if(topic.getStatus() != CatalogStatus.DRAFT) {
			isActive = true;
		}
		return isActive;
	}
	
	

}
