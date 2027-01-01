package com.primus.curriculum;

import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import com.primus.catalog.AcademicCatalogServiceApplication;
import com.primus.catalog.dto.CreateCurriculumVersionRequest;
import com.primus.catalog.dto.CurriculumSubtopicRequest;
import com.primus.catalog.dto.CurriculumTopicRequest;
import com.primus.catalog.entity.AcademicStream;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.entity.CurriculumSubtopic;
import com.primus.catalog.entity.CurriculumTopic;
import com.primus.catalog.entity.CurriculumVersion;
import com.primus.catalog.entity.CurriculumVersionStatus;
import com.primus.catalog.entity.Grade;
import com.primus.catalog.entity.GradeStage;
import com.primus.catalog.entity.Program;
import com.primus.catalog.entity.ProgramCategory;
import com.primus.catalog.entity.Subject;
import com.primus.catalog.entity.Subtopic;
import com.primus.catalog.entity.Topic;
import com.primus.catalog.exception.AcademicException;
import com.primus.catalog.repository.CurriculumVersionRepository;
import com.primus.catalog.repository.GradeRepository;
import com.primus.catalog.repository.ProgramRepository;
import com.primus.catalog.repository.SubjectRepository;
import com.primus.catalog.repository.SubtopicRepository;
import com.primus.catalog.repository.TopicRepository;
import com.primus.catalog.service.CurriculumSubtopicService;
import com.primus.catalog.service.CurriculumTopicService;
import com.primus.catalog.service.CurriculumVersionService;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(classes = AcademicCatalogServiceApplication.class)
@Transactional
class CurriculumLifecycleIntegrationTest {

	@Autowired
	private CurriculumVersionService curriculumVersionService;

	@Autowired
	private CurriculumTopicService curriculumTopicService;

	@Autowired
	private CurriculumSubtopicService curriculumSubtopicService;

	@Autowired
	private ProgramRepository programRepository;

	@Autowired
	private GradeRepository gradeRepository;

	@Autowired
	private SubjectRepository subjectRepository;

	@Autowired
	private TopicRepository topicRepository;

	@Autowired
	private SubtopicRepository subtopicRepository;

	@Autowired
	private CurriculumVersionRepository curriculumVersionRepository;

	private Program program;
	private Grade grade;
	private Subject subject;
	private Topic topic;
	private Topic topic2;
	private Subtopic subtopic;
	private Subtopic subtopic2;
	private CurriculumVersion draft;

	@BeforeEach
	void setUp() {
		String suffix = UUID.randomUUID().toString().substring(0, 8);

		program = new Program();
		program.setProgramCode("PROG-" + suffix);
		program.setProgramAcronym(("P" + suffix).substring(0, 6));
		program.setProgramName("Lifecycle Test Program " + suffix);
		program.setProgramCategory(ProgramCategory.BOARD);
		program.setProgramDescription("Program used by lifecycle tests.");
		program.setStatus(CatalogStatus.ACTIVE);
		programRepository.saveAndFlush(program);

		grade = new Grade();
		grade.setGradeCode("GRADE-" + suffix);
		grade.setGradeNumber(9001);
		grade.setGradeName("Grade 9001");
		grade.setGradeStage(GradeStage.PRIMARY);
		grade.setStatus(CatalogStatus.ACTIVE);
		gradeRepository.saveAndFlush(grade);

		subject = new Subject();
		subject.setSubjectCode("SUBJ-" + suffix);
		subject.setSubjectName("Lifecycle Test Subject " + suffix);
		subject.setSubjectAcronym(("S" + suffix).substring(0, 4));
		subject.setSubjectStream(AcademicStream.STEM);
		subject.setSubjectDescription("Subject used by lifecycle tests.");
		subject.setStatus(CatalogStatus.ACTIVE);
		subjectRepository.saveAndFlush(subject);

		topic = new Topic();
		topic.setSubjectId(subject.getId());
		topic.setTopicCode("TOPIC-" + suffix);
		topic.setTopicName("Lifecycle Topic " + suffix);
		topic.setTopicDescription("Topic used by lifecycle tests.");
		topic.setStatus(CatalogStatus.ACTIVE);
		topicRepository.saveAndFlush(topic);

		topic2 = new Topic();
		topic2.setSubjectId(subject.getId());
		topic2.setTopicCode("TOPIC2-" + suffix);
		topic2.setTopicName("Lifecycle Topic Two " + suffix);
		topic2.setTopicDescription("Second topic used by lifecycle tests.");
		topic2.setStatus(CatalogStatus.ACTIVE);
		topicRepository.saveAndFlush(topic2);

		subtopic = new Subtopic();
		subtopic.setTopicId(topic.getId());
		subtopic.setSubtopicCode("SUB-" + suffix);
		subtopic.setSubtopicName("Lifecycle Subtopic " + suffix);
		subtopic.setSubtopicDescription("Subtopic used by lifecycle tests.");
		subtopic.setStatus(CatalogStatus.ACTIVE);
		subtopicRepository.saveAndFlush(subtopic);

		subtopic2 = new Subtopic();
		subtopic2.setTopicId(topic2.getId());
		subtopic2.setSubtopicCode("SUB2-" + suffix);
		subtopic2.setSubtopicName("Lifecycle Subtopic Two " + suffix);
		subtopic2.setSubtopicDescription("Second subtopic used by lifecycle tests.");
		subtopic2.setStatus(CatalogStatus.ACTIVE);
		subtopicRepository.saveAndFlush(subtopic2);

		draft = new CurriculumVersion();
		draft.setProgramId(program.getId());
		draft.setGradeId(grade.getId());
		draft.setSubjectId(subject.getId());
		draft.setVersionNo("1.0");
		draft.setVersionName("Lifecycle Draft " + suffix);
		draft.setEffectiveFrom(LocalDate.now());
		draft.setEffectiveTo(LocalDate.now().plusYears(1));
		draft.setStatus(CurriculumVersionStatus.DRAFT);
		curriculumVersionRepository.saveAndFlush(draft);
	}

	@Test
	void createTopicMappingRejectsNonDraftStatus() {
		AcademicException ex = assertThrows(AcademicException.class, () -> curriculumTopicService.createCurriculumTopic(
				new CurriculumTopicRequest(draft.getId(), topic.getId(), 1, null, CatalogStatus.ACTIVE)));

		assertTrue(ex.getMessage().contains("DRAFT"));
	}

	@Test
	void updateCannotChangeTopicMappingStatus() {
		UUID id = addTopicMapping(draft, topic);

		assertThrows(AcademicException.class, () -> curriculumTopicService.updateCurriculumTopic(id,
				new CurriculumTopicRequest(draft.getId(), topic.getId(), 1, null, CatalogStatus.ACTIVE)));
	}

	@Test
	void updateCannotChangeSubtopicMappingStatus() {
		UUID topicMapping = addTopicMapping(draft, topic);
		UUID subtopicMapping = addSubtopicMapping(topicMapping, subtopic);

		assertThrows(AcademicException.class, () -> curriculumSubtopicService.updateCurriculumSubtopic(subtopicMapping,
				new CurriculumSubtopicRequest(topicMapping, subtopic.getId(), 1, null, CatalogStatus.ACTIVE)));
	}

	@Test
	void activateTopicMappingIsIdempotent() {
		UUID id = addTopicMapping(draft, topic);

		CurriculumTopic first = curriculumTopicService.activateCurriculumTopic(id);
		CurriculumTopic second = curriculumTopicService.activateCurriculumTopic(id);

		assertSame(CatalogStatus.ACTIVE, first.getStatus());
		assertSame(CatalogStatus.ACTIVE, second.getStatus());
	}

	@Test
	void activateSubtopicRequiresActiveParent() {
		UUID topicMapping = addTopicMapping(draft, topic);
		UUID subtopicMapping = addSubtopicMapping(topicMapping, subtopic);

		assertThrows(AcademicException.class, () -> curriculumSubtopicService.activateCurriculumSubtopic(subtopicMapping));
	}

	@Test
	void activateSubtopicAfterParentActivationSucceeds() {
		UUID topicMapping = addTopicMapping(draft, topic);
		UUID subtopicMapping = addSubtopicMapping(topicMapping, subtopic);

		curriculumTopicService.activateCurriculumTopic(topicMapping);
		CurriculumSubtopic activated = curriculumSubtopicService.activateCurriculumSubtopic(subtopicMapping);

		assertSame(CatalogStatus.ACTIVE, activated.getStatus());
	}

	@Test
	void publishRequiresTopicMapping() {
		assertThrows(AcademicException.class, () -> curriculumVersionService.publishCurriculum(draft.getId()));
	}

	@Test
	void publishRequiresSubtopicMapping() {
		UUID topicMapping = addTopicMapping(draft, topic);
		curriculumTopicService.activateCurriculumTopic(topicMapping);

		assertThrows(AcademicException.class, () -> curriculumVersionService.publishCurriculum(draft.getId()));
	}

	@Test
	void publishRejectsInactiveMappings() {
		UUID topicMapping = addTopicMapping(draft, topic);
		addSubtopicMapping(topicMapping, subtopic);
		curriculumTopicService.activateCurriculumTopic(topicMapping);

		assertThrows(AcademicException.class, () -> curriculumVersionService.publishCurriculum(draft.getId()));
	}

	@Test
	void publishSucceedsWhenAllMappingsAreActive() {
		UUID topicMapping = addTopicMapping(draft, topic);
		UUID subtopicMapping = addSubtopicMapping(topicMapping, subtopic);
		curriculumTopicService.activateCurriculumTopic(topicMapping);
		curriculumSubtopicService.activateCurriculumSubtopic(subtopicMapping);

		CurriculumVersion published = curriculumVersionService.publishCurriculum(draft.getId());

		assertSame(CurriculumVersionStatus.PUBLISHED, published.getStatus());
		assertSame(CatalogStatus.ACTIVE, curriculumTopicService.getCurriculumTopicById(topicMapping).getStatus());
		assertSame(CatalogStatus.ACTIVE, curriculumSubtopicService.getCurriculumSubtopicById(subtopicMapping).getStatus());
	}

	@Test
	void publishedMappingsCannotBeUpdated() {
		UUID topicMapping = addTopicMapping(draft, topic);
		UUID subtopicMapping = addSubtopicMapping(topicMapping, subtopic);
		curriculumTopicService.activateCurriculumTopic(topicMapping);
		curriculumSubtopicService.activateCurriculumSubtopic(subtopicMapping);
		curriculumVersionService.publishCurriculum(draft.getId());

		assertThrows(AcademicException.class, () -> curriculumTopicService.updateCurriculumTopic(topicMapping,
				new CurriculumTopicRequest(draft.getId(), topic.getId(), 1, "blocked", CatalogStatus.ACTIVE)));
		assertThrows(AcademicException.class, () -> curriculumSubtopicService.updateCurriculumSubtopic(subtopicMapping,
				new CurriculumSubtopicRequest(topicMapping, subtopic.getId(), 1, "blocked", CatalogStatus.ACTIVE)));
	}

	@Test
	void publishedMappingsCannotBeActivated() {
		UUID topicMapping = addTopicMapping(draft, topic);
		UUID subtopicMapping = addSubtopicMapping(topicMapping, subtopic);
		curriculumTopicService.activateCurriculumTopic(topicMapping);
		curriculumSubtopicService.activateCurriculumSubtopic(subtopicMapping);
		curriculumVersionService.publishCurriculum(draft.getId());

		assertThrows(AcademicException.class, () -> curriculumTopicService.activateCurriculumTopic(topicMapping));
		assertThrows(AcademicException.class, () -> curriculumSubtopicService.activateCurriculumSubtopic(subtopicMapping));
	}

	@Test
	void createMappingInPublishedVersionIsRejected() {
		UUID topicMapping = addTopicMapping(draft, topic);
		UUID subtopicMapping = addSubtopicMapping(topicMapping, subtopic);
		curriculumTopicService.activateCurriculumTopic(topicMapping);
		curriculumSubtopicService.activateCurriculumSubtopic(subtopicMapping);
		curriculumVersionService.publishCurriculum(draft.getId());

		assertThrows(AcademicException.class, () -> curriculumTopicService.createCurriculumTopic(
				new CurriculumTopicRequest(draft.getId(), topic2.getId(), 1, null, CatalogStatus.DRAFT)));
	}

	@Test
	void updateVersionRejectsStatusChange() {
		CreateCurriculumVersionRequest request = versionRequest(draft, CurriculumVersionStatus.PUBLISHED, "2.0");

		assertThrows(AcademicException.class, () -> curriculumVersionService.updateSyllabus(draft.getId(), request));
	}

	@Test
	void publishedVersionCannotBeUpdated() {
		UUID topicMapping = addTopicMapping(draft, topic);
		UUID subtopicMapping = addSubtopicMapping(topicMapping, subtopic);
		curriculumTopicService.activateCurriculumTopic(topicMapping);
		curriculumSubtopicService.activateCurriculumSubtopic(subtopicMapping);
		curriculumVersionService.publishCurriculum(draft.getId());

		assertThrows(AcademicException.class, () -> curriculumVersionService.updateSyllabus(draft.getId(),
				versionRequest(draft, CurriculumVersionStatus.PUBLISHED, "1.0")));
	}

	@Test
	void createVersionRejectsNonDraftStatus() {
		CreateCurriculumVersionRequest request = versionRequest(draft, CurriculumVersionStatus.PUBLISHED, "2.0");

		assertThrows(AcademicException.class, () -> curriculumVersionService.createSyllabus(request));
	}

	private UUID addTopicMapping(CurriculumVersion version, Topic masterTopic) {
		return curriculumTopicService.createCurriculumTopic(
				new CurriculumTopicRequest(version.getId(), masterTopic.getId(), 1, null, CatalogStatus.DRAFT)
		).getId();
	}

	private UUID addSubtopicMapping(UUID topicMapping, Subtopic masterSubtopic) {
		return curriculumSubtopicService.createCurriculumSubtopic(
				new CurriculumSubtopicRequest(topicMapping, masterSubtopic.getId(), 1, null, CatalogStatus.DRAFT)
		).getId();
	}

	private CreateCurriculumVersionRequest versionRequest(CurriculumVersion version, CurriculumVersionStatus status, String versionNo) {
		return new CreateCurriculumVersionRequest(
				version.getProgramId(),
				version.getGradeId(),
				version.getSubjectId(),
				versionNo,
				version.getVersionName(),
				version.getEffectiveFrom(),
				version.getEffectiveTo(),
				status
		);
	}
}