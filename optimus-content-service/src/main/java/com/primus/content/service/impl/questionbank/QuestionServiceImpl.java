
package com.primus.content.service.impl.questionbank;

import com.primus.content.dto.questionbank.request.CreateQuestionRequest;
import com.primus.content.dto.questionbank.request.CreateQuestionVersionRequest;
import com.primus.content.dto.questionbank.response.QuestionResponse;

import com.primus.content.entity.questionbank.Question;
import com.primus.content.entity.questionbank.QuestionCurriculumSubtopic;

import com.primus.content.repository.questionbank.QuestionRepository;
import com.primus.content.repository.questionbank.QuestionVersionRepository;
import com.primus.content.repository.questionbank.QuestionCurriculumSubtopicRepository;

import com.primus.content.service.questionbank.QuestionService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.time.LocalDateTime;

import com.primus.content.entity.questionbank.QuestionVersion;
import com.primus.content.dto.questionbank.response.QuestionListItemResponse;
import com.primus.content.dto.questionbank.response.QuestionMyReviewPageResponse;
import com.primus.content.dto.questionbank.response.QuestionMyReviewResponse;
import com.primus.content.dto.questionbank.response.QuestionPageResponse;
import com.primus.content.dto.questionbank.response.QuestionLatestVersionResponse;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;

import java.util.ArrayList;
import java.util.Locale;

import com.primus.content.dto.questionbank.response.QuestionDetailResponse;
import com.primus.content.dto.questionbank.response.QuestionSourceResponse;
import com.primus.content.dto.questionbank.response.QuestionVersionResponse;
import com.primus.content.entity.questionbank.QuestionSource;
import com.primus.content.repository.questionbank.QuestionSourceRepository;
import com.primus.content.service.questionbank.QuestionVersionService;



@Service
public class QuestionServiceImpl implements QuestionService {

    private final QuestionRepository questionRepository;

    private final QuestionVersionRepository questionVersionRepository;
    private final QuestionSourceRepository questionSourceRepository;
    private final QuestionVersionService questionVersionService;
    private final QuestionCurriculumSubtopicRepository mappingRepository;

    public QuestionServiceImpl(
            QuestionRepository questionRepository,
            QuestionCurriculumSubtopicRepository mappingRepository,
            QuestionVersionRepository questionVersionRepository,
            QuestionSourceRepository questionSourceRepository,
            QuestionVersionService questionVersionService) {

        this.questionRepository = questionRepository;
        this.mappingRepository = mappingRepository;
        this.questionVersionRepository = questionVersionRepository;
        this.questionSourceRepository = questionSourceRepository;
        this.questionVersionService = questionVersionService;
    }

    // =====================================================
    // CREATE QUESTION
    // =====================================================

    @Override
    @Transactional
    public QuestionResponse createQuestion(
            CreateQuestionRequest request,
            UUID createdByUserId) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Question request is required");
        }

        if (createdByUserId == null) {
            throw new IllegalArgumentException(
                    "Authenticated user ID is required");
        }

        if (request.curriculumSubtopicIds() == null ||
                request.curriculumSubtopicIds().isEmpty()) {
            throw new IllegalArgumentException(
                    "At least one curriculum subtopic is required");
        }

        List<UUID> subtopicIds = request.curriculumSubtopicIds()
                .stream()
                .distinct()
                .toList();

        if (subtopicIds.contains(null)) {
            throw new IllegalArgumentException(
                    "Curriculum subtopic ID cannot be null");
        }

        Question question = new Question();

        question.setQuestionType(request.questionType());
        question.setCreatedBy(null);
        question.setCreatedByUserId(createdByUserId.toString());
        question.setStatus("DRAFT");

        Question saved = questionRepository.save(question);

        // Persist curriculum mappings.
        for (UUID subtopicId : subtopicIds) {

            QuestionCurriculumSubtopic mapping =
                    new QuestionCurriculumSubtopic();

            mapping.setQuestionId(saved.getQuestionId());
            mapping.setCurriculumSubtopicId(subtopicId);

            mappingRepository.save(mapping);
        }

        // Atomically create the initial question version when version content
        // is provided. The entire operation (question + mappings + version +
        // options + answers + tags) runs in a single @Transactional boundary.
        Long initialVersionId = null;
        if (request.questionText() != null &&
                request.difficulty() != null &&
                request.options() != null &&
                request.answerData() != null) {

            CreateQuestionVersionRequest versionRequest =
                    new CreateQuestionVersionRequest(
                            request.questionText(),
                            request.difficulty(),
                            request.explanation(),
                            request.options(),
                            request.answerData(),
                            request.answerExplanation(),
                            request.tagIds()
                    );

            QuestionVersionResponse versionResponse =
                    questionVersionService.createVersion(
                            saved.getQuestionId(),
                            versionRequest,
                            createdByUserId);

            initialVersionId = versionResponse.questionVersionId();
        }

        return new QuestionResponse(
                saved.getQuestionId(),
                initialVersionId,
                saved.getQuestionType(),
                saved.getStatus(),
                subtopicIds
        );
    }
    // =====================================================
    // GET QUESTION
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public QuestionResponse getQuestion(Long questionId) {

        Question question = questionRepository.findById(questionId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Question not found: " + questionId));

        List<UUID> subtopicIds = mappingRepository
                .findByQuestionId(questionId)
                .stream()
                .map(mapping -> mapping.getCurriculumSubtopicId())
                .toList();

        return new QuestionResponse(
                question.getQuestionId(),
                null,
                question.getQuestionType(),
                question.getStatus(),
                subtopicIds
        );
    }

    // =====================================================
    // DELETE QUESTION
    // =====================================================

    @Override
    @Transactional
    public void deleteQuestion(Long questionId) {

        Question question = questionRepository.findById(questionId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Question not found: " + questionId));

        // Do not physically delete question records.
        // Archive the question instead.
        question.setStatus("ARCHIVED");

        questionRepository.save(question);
    }
    
    

    // =====================================================
    // LIST QUESTIONS WITH PAGINATION AND FILTERS
    // =====================================================

    

@Override
@Transactional(readOnly = true)
public QuestionPageResponse listQuestions(
        int page,
        int size,
        String search,
        String questionType,
        String status,
        String difficulty,
        String sortBy,
        String sortDir) {

    // 1. Validate pagination
    if (page < 0) {
        throw new IllegalArgumentException(
                "Page number cannot be negative");
    }

    if (size < 1 || size > 100) {
        throw new IllegalArgumentException(
                "Page size must be between 1 and 100");
    }

    // 2. Validate sorting
    List<String> allowedSortFields = List.of(
            "questionId",
            "questionType",
            "status",
            "createdAt",
            "updatedAt"
    );

    if (!allowedSortFields.contains(sortBy)) {
        throw new IllegalArgumentException(
                "Invalid sort field: " + sortBy);
    }

    Sort.Direction direction =
            "asc".equalsIgnoreCase(sortDir)
                    ? Sort.Direction.ASC
                    : Sort.Direction.DESC;

    Pageable pageable = PageRequest.of(
            page,
            size,
            Sort.by(direction, sortBy)
    );

    // 3. Normalize filters
    String normalizedSearch = normalize(search);
    String normalizedQuestionType = normalize(questionType);
    String normalizedStatus = normalize(status);
    String normalizedDifficulty = normalize(difficulty);

    // 4. Build dynamic specification
    Specification<Question> specification =
            (root, query, cb) -> {

        List<Predicate> predicates = new ArrayList<>();

        // Question type filter
        if (normalizedQuestionType != null) {
            predicates.add(
                    cb.equal(
                            cb.lower(root.<String>get("questionType")),
                            normalizedQuestionType.toLowerCase(Locale.ROOT)
                    )
            );
        }

        // Question status filter
        if (normalizedStatus != null) {
            predicates.add(
                    cb.equal(
                            cb.upper(root.<String>get("status")),
                            normalizedStatus.toUpperCase(Locale.ROOT)
                    )
            );
        }

        // Search latest question version text
        if (normalizedSearch != null) {

            Subquery<Integer> maxVersionQuery =
                    query.subquery(Integer.class);

            Root<QuestionVersion> maxVersionRoot =
                    maxVersionQuery.from(QuestionVersion.class);

            maxVersionQuery.select(
                    cb.max(maxVersionRoot.<Integer>get("versionNo"))
            );

            maxVersionQuery.where(
                    cb.equal(
                            maxVersionRoot.get("question")
                                    .get("questionId"),
                            root.get("questionId")
                    )
            );

            Subquery<Long> searchQuery =
                    query.subquery(Long.class);

            Root<QuestionVersion> versionRoot =
                    searchQuery.from(QuestionVersion.class);

            searchQuery.select(
                    versionRoot.get("questionVersionId")
            );

            searchQuery.where(
                    cb.equal(
                            versionRoot.get("question")
                                    .get("questionId"),
                            root.get("questionId")
                    ),
                    cb.equal(
                            versionRoot.get("versionNo"),
                            maxVersionQuery
                    ),
                    cb.like(
                            cb.lower(
                                    versionRoot.<String>get("questionText")
                            ),
                            "%" + normalizedSearch.toLowerCase(Locale.ROOT) + "%"
                    )
            );

            predicates.add(
                    cb.exists(searchQuery)
            );
        }

        // Difficulty filter on latest version
        if (normalizedDifficulty != null) {

            Subquery<Integer> maxVersionQuery =
                    query.subquery(Integer.class);

            Root<QuestionVersion> maxVersionRoot =
                    maxVersionQuery.from(QuestionVersion.class);

            maxVersionQuery.select(
                    cb.max(maxVersionRoot.<Integer>get("versionNo"))
            );

            maxVersionQuery.where(
                    cb.equal(
                            maxVersionRoot.get("question")
                                    .get("questionId"),
                            root.get("questionId")
                    )
            );

            Subquery<Long> difficultyQuery =
                    query.subquery(Long.class);

            Root<QuestionVersion> versionRoot =
                    difficultyQuery.from(QuestionVersion.class);

            difficultyQuery.select(
                    versionRoot.get("questionVersionId")
            );

            difficultyQuery.where(
                    cb.equal(
                            versionRoot.get("question")
                                    .get("questionId"),
                            root.get("questionId")
                    ),
                    cb.equal(
                            versionRoot.get("versionNo"),
                            maxVersionQuery
                    ),
                    cb.equal(
                            cb.upper(
                                    versionRoot.<String>get("difficulty")
                            ),
                            normalizedDifficulty.toUpperCase(Locale.ROOT)
                    )
            );

            predicates.add(
                    cb.exists(difficultyQuery)
            );
        }

        return cb.and(predicates.toArray(new Predicate[0]));
    };

    // 5. Execute paginated query
    Page<Question> questionPage =
            questionRepository.findAll(specification, pageable);

    // 6. Convert entities to response DTOs
    Page<QuestionListItemResponse> responsePage =
            questionPage.map(this::mapToListItem);

    // 7. Return pagination response
    return new QuestionPageResponse(
            responsePage.getContent(),
            responsePage.getNumber(),
            responsePage.getSize(),
            responsePage.getTotalElements(),
            responsePage.getTotalPages(),
            responsePage.isFirst(),
            responsePage.isLast()
    );
}

    @Override
    @Transactional(readOnly = true)
    public QuestionMyReviewPageResponse listMyReviews(
            UUID reviewerUserId,
            int page,
            int size,
            String search,
            String questionType,
            String difficulty,
            String sortBy,
            String sortDir) {

        if (page < 0) {
            throw new IllegalArgumentException("Page number cannot be negative");
        }

        if (size < 1 || size > 100) {
            throw new IllegalArgumentException("Page size must be between 1 and 100");
        }

        List<String> allowedSortFields = List.of(
                "questionId",
                "questionType",
                "status",
                "createdAt",
                "updatedAt"
        );

        if (!allowedSortFields.contains(sortBy)) {
            throw new IllegalArgumentException("Invalid sort field: " + sortBy);
        }

        Sort.Direction direction =
                "asc".equalsIgnoreCase(sortDir)
                        ? Sort.Direction.ASC
                        : Sort.Direction.DESC;

        Pageable pageable = PageRequest.of(page, size);

        Page<Question> questionPage =
                questionRepository.findMyReviews(reviewerUserId.toString(), pageable);

        Page<QuestionMyReviewResponse> responsePage =
                questionPage.map(q -> mapToMyReviewResponse(q));

        return new QuestionMyReviewPageResponse(
                responsePage.getContent(),
                responsePage.getNumber(),
                responsePage.getSize(),
                responsePage.getTotalElements(),
                responsePage.getTotalPages(),
                responsePage.isFirst(),
                responsePage.isLast()
        );
    }

    private QuestionMyReviewResponse mapToMyReviewResponse(Question question) {

        Long questionId = question.getQuestionId();

        QuestionVersion latestVersion = questionVersionRepository
                .findTopByQuestion_QuestionIdOrderByVersionNoDesc(questionId)
                .orElse(null);

        String assignmentType = "QUESTION";
        UUID assignedReviewerUserId = null;
        String workflowStatus = question.getStatus();
        LocalDateTime assignedAt = null;

        if (latestVersion != null
                && latestVersion.getAssignedReviewerUserId() != null
                && latestVersion.getAssignedReviewerUserId().equals(
                        question.getAssignedReviewerUserId())) {
            assignmentType = "VERSION";
            assignedReviewerUserId = UUID.fromString(latestVersion.getAssignedReviewerUserId());
            workflowStatus = latestVersion.getStatus();
        } else if (question.getAssignedReviewerUserId() != null) {
            assignmentType = "QUESTION";
            assignedReviewerUserId = UUID.fromString(question.getAssignedReviewerUserId());
        }

        return new QuestionMyReviewResponse(
                questionId,
                latestVersion != null ? latestVersion.getQuestionVersionId() : null,
                latestVersion != null ? latestVersion.getVersionNo() : null,
                latestVersion != null ? latestVersion.getQuestionText() : null,
                question.getQuestionType(),
                latestVersion != null ? latestVersion.getDifficulty() : null,
                workflowStatus,
                assignmentType,
                assignedReviewerUserId,
                question.getCreatedByUserId() != null
                        ? UUID.fromString(question.getCreatedByUserId())
                        : null,
                question.getCreatedAt(),
                latestVersion != null ? latestVersion.getSubmittedAt() : null,
                assignedAt
        );
    }

private String normalize(String value) {
    if (value == null || value.isBlank()) {
        return null;
    }

    return value.trim();
}


    // =====================================================
    // MAP QUESTION TO LIST RESPONSE
    // =====================================================

    private QuestionListItemResponse mapToListItem(Question question) {

        Long questionId = question.getQuestionId();

        List<UUID> subtopicIds = mappingRepository
                .findByQuestionId(questionId)
                .stream()
                .map(mapping -> mapping.getCurriculumSubtopicId())
                .toList();

        QuestionLatestVersionResponse latestVersionResponse = null;

        QuestionVersion latestVersion = questionVersionRepository
                .findTopByQuestion_QuestionIdOrderByVersionNoDesc(
                        questionId)
                .orElse(null);

        if (latestVersion != null) {
            latestVersionResponse = new QuestionLatestVersionResponse(
                    latestVersion.getQuestionVersionId(),
                    latestVersion.getVersionNo(),
                    latestVersion.getQuestionText(),
                    latestVersion.getDifficulty(),
                    latestVersion.getStatus(),
                    latestVersion.getAssignedReviewerUserId() != null
                            ? UUID.fromString(latestVersion.getAssignedReviewerUserId())
                            : null
            );
        }

        return new QuestionListItemResponse(
                questionId,
                question.getQuestionType(),
                question.getStatus(),
                question.getCreatedBy(),
                subtopicIds,
                latestVersionResponse,
                question.getCreatedAt(),
                question.getUpdatedAt()
        );
    }

    private String normalizeFilter(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
    
	/*
	 * @Override
	 * 
	 * @Transactional(readOnly = true) public QuestionDetailResponse
	 * getQuestionDetails(Long questionId) {
	 * 
	 * Question question = questionRepository.findById(questionId) .orElseThrow(()
	 * -> new IllegalArgumentException( "Question not found: " + questionId));
	 * 
	 * List<UUID> subtopicIds = mappingRepository .findByQuestionId(questionId)
	 * .stream() .map(QuestionCurriculumSubtopic::getCurriculumSubtopicId)
	 * .toList();
	 * 
	 * QuestionDetailResponse response = new QuestionDetailResponse();
	 * 
	 * response.setQuestionId(question.getQuestionId());
	 * response.setQuestionType(question.getQuestionType());
	 * response.setCreatedBy(question.getCreatedBy());
	 * response.setStatus(question.getStatus());
	 * response.setCurriculumSubtopicIds(subtopicIds);
	 * response.setCreatedAt(question.getCreatedAt());
	 * response.setUpdatedAt(question.getUpdatedAt());
	 * 
	 * return response; }
	 */

@Override
@Transactional(readOnly = true)
public QuestionDetailResponse getQuestionDetails(Long questionId) {

    // 1. Fetch question master
    Question question = questionRepository.findById(questionId)
            .orElseThrow(() ->
                    new IllegalArgumentException(
                            "Question not found: " + questionId));

    // 2. Fetch curriculum subtopic mappings
    List<UUID> subtopicIds = mappingRepository
            .findByQuestionId(questionId)
            .stream()
            .map(QuestionCurriculumSubtopic::getCurriculumSubtopicId)
            .toList();

    // 3. Fetch question sources
    List<QuestionSourceResponse> sources = questionSourceRepository
            .findByQuestionQuestionId(questionId)
            .stream()
            .map(source -> {

                QuestionSourceResponse sourceResponse =
                        new QuestionSourceResponse();

                sourceResponse.setQuestionSourceId(
                        source.getQuestionSourceId());

                sourceResponse.setSourceDetails(
                        source.getSourceDetails());

                sourceResponse.setUsageRights(
                        source.getUsageRights());

                return sourceResponse;
            })
            .toList();

    // 4. Fetch all question versions
    List<QuestionVersionResponse> versions =
            questionVersionRepository
                    .findByQuestion_QuestionIdOrderByVersionNoDesc(
                            questionId)
                    .stream()
                    .map(version ->
                            questionVersionService.getVersion(
                                    version.getQuestionVersionId()))
                    .toList();

    // 5. Build question details response
    QuestionDetailResponse response = new QuestionDetailResponse();

    response.setQuestionId(question.getQuestionId());
    response.setQuestionType(question.getQuestionType());
    response.setCreatedBy(question.getCreatedBy());
    response.setStatus(question.getStatus());

    response.setCurriculumSubtopicIds(subtopicIds);
    response.setSources(sources);
    response.setVersions(versions);

    response.setCreatedAt(question.getCreatedAt());
    response.setUpdatedAt(question.getUpdatedAt());
    System.out.println("========== QUESTION DETAILS DEBUG ==========");

    System.out.println("Question ID: " + questionId);

    System.out.println("Sources count: " + sources.size());

    System.out.println("Versions count: " + versions.size());

    System.out.println("Response sources: " + response.getSources());

    System.out.println("Response versions: " + response.getVersions());

    System.out.println("============================================");
    return response;
}

}
