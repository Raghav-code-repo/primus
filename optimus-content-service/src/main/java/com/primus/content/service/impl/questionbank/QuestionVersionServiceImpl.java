
package com.primus.content.service.impl.questionbank;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import com.primus.content.dto.questionbank.request.CreateQuestionVersionRequest;
import com.primus.content.dto.questionbank.request.QuestionOptionRequest;
import com.primus.content.dto.questionbank.request.UpdateQuestionVersionRequest;
import com.primus.content.dto.questionbank.response.QuestionAnswerResponse;
import com.primus.content.dto.questionbank.response.QuestionOptionResponse;
import com.primus.content.dto.questionbank.response.QuestionVersionResponse;

import com.primus.content.entity.questionbank.Question;
import com.primus.content.entity.questionbank.QuestionAnswer;
import com.primus.content.entity.questionbank.QuestionOption;
import com.primus.content.entity.questionbank.QuestionVersion;
import com.primus.content.entity.questionbank.QuestionVersionTag;

import com.primus.content.exception.ContentException;

import com.primus.content.repository.questionbank.QuestionAnswerRepository;
import com.primus.content.repository.questionbank.QuestionOptionRepository;
import com.primus.content.repository.questionbank.QuestionRepository;
import com.primus.content.repository.questionbank.QuestionTagRepository;
import com.primus.content.repository.questionbank.QuestionVersionRepository;
import com.primus.content.repository.questionbank.QuestionVersionTagRepository;

import com.primus.content.service.questionbank.QuestionVersionService;

@Service
@Transactional
public class QuestionVersionServiceImpl implements QuestionVersionService {

    private final QuestionRepository questionRepository;
    private final QuestionVersionRepository questionVersionRepository;
    private final QuestionOptionRepository questionOptionRepository;
    private final QuestionAnswerRepository questionAnswerRepository;
    private final QuestionTagRepository questionTagRepository;
    private final QuestionVersionTagRepository questionVersionTagRepository;
    private final ObjectMapper objectMapper;

    public QuestionVersionServiceImpl(
            QuestionRepository questionRepository,
            QuestionVersionRepository questionVersionRepository,
            QuestionOptionRepository questionOptionRepository,
            QuestionAnswerRepository questionAnswerRepository,
            QuestionTagRepository questionTagRepository,
            QuestionVersionTagRepository questionVersionTagRepository,
            ObjectMapper objectMapper) {

        this.questionRepository = questionRepository;
        this.questionVersionRepository = questionVersionRepository;
        this.questionOptionRepository = questionOptionRepository;
        this.questionAnswerRepository = questionAnswerRepository;
        this.questionTagRepository = questionTagRepository;
        this.questionVersionTagRepository = questionVersionTagRepository;
        this.objectMapper = objectMapper;
    }

    // =====================================================
    // CREATE QUESTION VERSION
    // =====================================================

    @Override
    public QuestionVersionResponse createVersion(
            Long questionId,
            CreateQuestionVersionRequest request,
            UUID actorUserId) {

        if (questionId == null) {
            throw ContentException.bad("Question ID is required");
        }

        if (request == null) {
            throw ContentException.bad("Create request cannot be null");
        }

        if (actorUserId == null) {
            throw ContentException.forbidden(
                    "Authenticated user ID is required");
        }

        validateRequest(
                request.questionText(),
                request.difficulty(),
                request.options(),
                request.answerData());

        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> ContentException.missing(
                        "Question not found: " + questionId));

        int nextVersionNo = questionVersionRepository
                .findTopByQuestion_QuestionIdOrderByVersionNoDesc(questionId)
                .map(version -> version.getVersionNo() + 1)
                .orElse(1);

        JsonNode answerJson = parseAnswerData(request.answerData());

        validateMcqAnswer(
                question.getQuestionType(),
                request.options(),
                answerJson);

        QuestionVersion version = new QuestionVersion();

        version.setQuestion(question);
        version.setVersionNo(nextVersionNo);
        version.setQuestionText(request.questionText());
        version.setDifficulty(request.difficulty());
        version.setExplanation(request.explanation());
        version.setStatus("DRAFT");

        // Record the authenticated user who created this version.
        version.setCreatedByUserId(actorUserId.toString());

        QuestionVersion savedVersion =
                questionVersionRepository.save(version);

        saveOptions(savedVersion, request.options());

        QuestionAnswer answer = new QuestionAnswer();
        answer.setQuestionVersion(savedVersion);
        answer.setAnswerData(answerJson);
        answer.setExplanation(request.answerExplanation());

        questionAnswerRepository.save(answer);

        replaceTags(
                savedVersion.getQuestionVersionId(),
                request.tagIds());

        return getVersion(savedVersion.getQuestionVersionId());
    }

    // =====================================================
    // UPDATE QUESTION VERSION
    // =====================================================

    @Override
    public QuestionVersionResponse updateVersion(
            Long questionVersionId,
            UpdateQuestionVersionRequest request,
            UUID actorUserId) {

        if (questionVersionId == null) {
            throw ContentException.bad(
                    "Question version ID is required");
        }

        if (request == null) {
            throw ContentException.bad(
                    "Update request cannot be null");
        }

        QuestionVersion version = questionVersionRepository
                .findById(questionVersionId)
                .orElseThrow(() -> ContentException.missing(
                        "Question version not found: "
                                + questionVersionId));

     // Authenticated user is mandatory.
        if (actorUserId == null) {
            throw ContentException.forbidden(
                    "Authenticated user ID is required");
        }

        // Only the original creator can update this version.
        if (version.getCreatedByUserId() == null
                || !version.getCreatedByUserId()
                        .equals(actorUserId.toString())) {

            throw ContentException.forbidden(
                    "Only the creator of this question version can update it");
        }

        // Only DRAFT versions are editable.
        if (!"DRAFT".equalsIgnoreCase(version.getStatus())) {
            throw ContentException.bad(
                    "Only DRAFT question versions can be updated");
        }

        validateRequest(
                request.questionText(),
                request.difficulty(),
                request.options(),
                request.answerData());

        JsonNode answerJson = parseAnswerData(request.answerData());

        validateMcqAnswer(
                version.getQuestion().getQuestionType(),
                request.options(),
                answerJson);

        version.setQuestionText(request.questionText());
        version.setDifficulty(request.difficulty());
        version.setExplanation(request.explanation());

        questionVersionRepository.save(version);

        // Replace existing options.
        questionOptionRepository
                .deleteByQuestionVersion_QuestionVersionId(
                        questionVersionId);

        questionOptionRepository.flush();

        saveOptions(version, request.options());

        // Update the existing answer.
        List<QuestionAnswer> existingAnswers =
                questionAnswerRepository
                        .findByQuestionVersion_QuestionVersionId(
                                questionVersionId);

        QuestionAnswer answer;

        if (existingAnswers.isEmpty()) {

            answer = new QuestionAnswer();
            answer.setQuestionVersion(version);

        } else {

            answer = existingAnswers.get(0);

            // Clean up legacy duplicate answers, if any.
            if (existingAnswers.size() > 1) {
                questionAnswerRepository.deleteAll(
                        existingAnswers.subList(
                                1,
                                existingAnswers.size()));
            }
        }

        answer.setAnswerData(answerJson);
        answer.setExplanation(request.answerExplanation());

        questionAnswerRepository.save(answer);

        // Replace version tags.
        replaceTags(questionVersionId, request.tagIds());

        return getVersion(questionVersionId);
    }

    // =====================================================
    // GET ALL VERSIONS FOR A QUESTION
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public List<QuestionVersionResponse> getVersionsByQuestionId(
            Long questionId) {

        if (questionId == null) {
            throw ContentException.bad("Question ID is required");
        }

        questionRepository.findById(questionId)
                .orElseThrow(() -> ContentException.missing(
                        "Question not found: " + questionId));

        List<QuestionVersion> versions =
                questionVersionRepository
                        .findByQuestion_QuestionIdOrderByVersionNoDesc(
                                questionId);

        return versions.stream()
                .map(version ->
                        getVersion(version.getQuestionVersionId()))
                .toList();
    }

    // =====================================================
    // GET SINGLE QUESTION VERSION
    // =====================================================

    /**
     * GET a single question version, enforcing assignment/creator access unless
     * the authenticated principal has an explicit broad question-management
     * permission. Reviewers cannot read another reviewer's assigned version.
     */
    @Override
    @Transactional(readOnly = true)
    public QuestionVersionResponse getVersionForActor(
            Long questionVersionId,
            UUID actorUserId,
            boolean broadAccess) {

        if (questionVersionId == null) {
            throw ContentException.bad("Question version ID is required");
        }

        QuestionVersion version = questionVersionRepository
                .findById(questionVersionId)
                .orElseThrow(() -> ContentException.missing(
                        "Question version not found: " + questionVersionId));

        assertCanView(version, actorUserId, broadAccess);

        return toVersionResponse(version);
    }

    /**
     * Internal/unscoped lookup used by creation, update and list flows that
     * already enforce their own ownership checks.
     */
    @Override
    @Transactional(readOnly = true)
    public QuestionVersionResponse getVersion(Long questionVersionId) {
        if (questionVersionId == null) {
            throw ContentException.bad("Question version ID is required");
        }
        QuestionVersion version = questionVersionRepository
                .findById(questionVersionId)
                .orElseThrow(() -> ContentException.missing(
                        "Question version not found: " + questionVersionId));
        return toVersionResponse(version);
    }

    private void assertCanView(
            QuestionVersion version,
            UUID actorUserId,
            boolean broadAccess) {

        if (actorUserId == null) {
            throw ContentException.forbidden(
                    "Authenticated user ID is required");
        }

        if (broadAccess) {
            return;
        }

        String assignedReviewer = version.getAssignedReviewerUserId();
        String creator = version.getCreatedByUserId();

        boolean isAssignedReviewer = assignedReviewer != null
                && assignedReviewer.equals(actorUserId.toString());
        boolean isCreator = creator != null
                && creator.equals(actorUserId.toString());

        if (!isAssignedReviewer && !isCreator) {
            throw ContentException.forbidden(
                    "Only the assigned reviewer or creator can view this question version");
        }
    }

    private QuestionVersionResponse toVersionResponse(
            QuestionVersion version) {

        List<QuestionOption> options =
                questionOptionRepository
                        .findByQuestionVersion_QuestionVersionId(
                                version.getQuestionVersionId());

        List<QuestionAnswer> answers =
                questionAnswerRepository
                        .findByQuestionVersion_QuestionVersionId(
                                version.getQuestionVersionId());

        List<QuestionVersionTag> mappings =
                questionVersionTagRepository
                        .findByQuestionVersionId(version.getQuestionVersionId());

        List<Long> tagIds = mappings.stream()
                .map(QuestionVersionTag::getTagId)
                .toList();

        List<QuestionOptionResponse> optionResponses =
                options.stream()
                        .map(option -> new QuestionOptionResponse(
                                option.getOptionId(),
                                option.getOptionText(),
                                option.getDisplayOrder()))
                        .toList();

        List<QuestionAnswerResponse> answerResponses =
                answers.stream()
                        .map(answer -> new QuestionAnswerResponse(
                                answer.getQuestionAnswerId(),
                                answer.getAnswerData() == null
                                        ? null
                                        : answer.getAnswerData().toString(),
                                answer.getExplanation()))
                        .toList();

        return new QuestionVersionResponse(
                version.getQuestionVersionId(),
                version.getQuestion().getQuestionId(),
                version.getVersionNo(),
                version.getQuestionText(),
                version.getDifficulty(),
                version.getExplanation(),
                version.getStatus(),
                optionResponses,
                answerResponses,
                tagIds,
                version.getCreatedAt());
    }

    // =====================================================
    // REQUEST VALIDATION
    // =====================================================

    private void validateRequest(
            String questionText,
            String difficulty,
            List<QuestionOptionRequest> options,
            String answerData) {

        if (questionText == null || questionText.isBlank()) {
            throw ContentException.bad("Question text is required");
        }

        if (difficulty == null || difficulty.isBlank()) {
            throw ContentException.bad("Difficulty is required");
        }

        if (options == null || options.isEmpty()) {
            throw ContentException.bad(
                    "At least one question option is required");
        }

        if (answerData == null || answerData.isBlank()) {
            throw ContentException.bad("Answer data is required");
        }

        Set<Integer> displayOrders = new HashSet<>();

        for (QuestionOptionRequest option : options) {

            if (option == null) {
                throw ContentException.bad(
                        "Question option cannot be null");
            }

            if (option.optionText() == null
                    || option.optionText().isBlank()) {
                throw ContentException.bad(
                        "Option text cannot be empty");
            }

            if (option.displayOrder() == null
                    || option.displayOrder() <= 0) {
                throw ContentException.bad(
                        "Option display order must be greater than zero");
            }

            if (!displayOrders.add(option.displayOrder())) {
                throw ContentException.bad(
                        "Duplicate option display order: "
                                + option.displayOrder());
            }
        }
    }

    // =====================================================
    // JSON ANSWER PARSING
    // =====================================================

    private JsonNode parseAnswerData(String answerData) {

        try {

            JsonNode answerJson = objectMapper.readTree(answerData);

            if (answerJson == null || !answerJson.isObject()) {
                throw ContentException.bad(
                        "answerData must be a valid JSON object");
            }

            return answerJson;

        } catch (JacksonException exception) {

            throw ContentException.bad(
                    "Invalid answerData JSON: "
                            + exception.getMessage());
        }
    }

    // =====================================================
    // MCQ ANSWER VALIDATION
    // =====================================================

    private void validateMcqAnswer(
            String questionType,
            List<QuestionOptionRequest> options,
            JsonNode answerJson) {

        if (!"MCQ".equalsIgnoreCase(questionType)) {
            return;
        }

        if (options == null || options.isEmpty()) {
            throw ContentException.bad(
                    "MCQ must contain at least one option");
        }

        Set<Integer> validOrders = new HashSet<>();

        for (QuestionOptionRequest option : options) {
            validOrders.add(option.displayOrder());
        }

        // New format:
        // { "correctOptionOrders": [2] }

        JsonNode correctOrders =
                answerJson.get("correctOptionOrders");

        if (correctOrders != null) {

            if (!correctOrders.isArray()
                    || correctOrders.isEmpty()) {
                throw ContentException.bad(
                        "correctOptionOrders must be a non-empty JSON array");
            }

            Set<Integer> selectedOrders = new HashSet<>();

            for (JsonNode orderNode : correctOrders) {

                if (!orderNode.isIntegralNumber()) {
                    throw ContentException.bad(
                            "Correct option orders must be integers");
                }

                int order = orderNode.intValue();

                if (!validOrders.contains(order)) {
                    throw ContentException.bad(
                            "Invalid correct option order: " + order);
                }

                if (!selectedOrders.add(order)) {
                    throw ContentException.bad(
                            "Duplicate correct option order: " + order);
                }
            }

            return;
        }

        // Legacy format:
        // { "correctOption": "B", "correctValue": "3" }

        JsonNode correctOptionNode =
                answerJson.get("correctOption");

        if (correctOptionNode == null
                || !correctOptionNode.isTextual()) {
            throw ContentException.bad(
                    "MCQ answer must contain correctOption "
                            + "or correctOptionOrders");
        }

        String label = correctOptionNode.asText()
                .trim()
                .toUpperCase();

        if (label.length() != 1
                || label.charAt(0) < 'A'
                || label.charAt(0) > 'Z') {
            throw ContentException.bad(
                    "correctOption must be a valid option label such as A or B");
        }

        int selectedOrder = label.charAt(0) - 'A' + 1;

        if (!validOrders.contains(selectedOrder)) {
            throw ContentException.bad(
                    "Correct option does not exist: " + label);
        }

        JsonNode correctValueNode =
                answerJson.get("correctValue");

        if (correctValueNode != null) {

            String correctValue = correctValueNode.asText();

            String actualOptionText = options.stream()
                    .filter(option ->
                            option.displayOrder() == selectedOrder)
                    .findFirst()
                    .orElseThrow()
                    .optionText();

            if (!actualOptionText.equals(correctValue)) {
                throw ContentException.bad(
                        "correctValue does not match the selected option");
            }
        }
    }

    // =====================================================
    // SAVE OPTIONS
    // =====================================================

    private void saveOptions(
            QuestionVersion version,
            List<QuestionOptionRequest> optionRequests) {

        for (QuestionOptionRequest optionRequest : optionRequests) {

            QuestionOption option = new QuestionOption();

            option.setQuestionVersion(version);
            option.setOptionText(optionRequest.optionText());
            option.setDisplayOrder(optionRequest.displayOrder());

            questionOptionRepository.save(option);
        }
    }

    // =====================================================
    // REPLACE QUESTION VERSION TAGS
    // =====================================================

    private void replaceTags(
            Long questionVersionId,
            List<Long> requestedTagIds) {

        List<QuestionVersionTag> existingMappings =
                questionVersionTagRepository
                        .findByQuestionVersionId(questionVersionId);

        questionVersionTagRepository.deleteAll(existingMappings);
        questionVersionTagRepository.flush();

        if (requestedTagIds == null || requestedTagIds.isEmpty()) {
            return;
        }

        List<Long> tagIds = requestedTagIds.stream()
                .distinct()
                .toList();

        for (Long tagId : tagIds) {

            if (tagId == null) {
                throw ContentException.bad("Tag ID cannot be null");
            }

            questionTagRepository.findById(tagId)
                    .orElseThrow(() -> ContentException.missing(
                            "Question tag not found: " + tagId));

            QuestionVersionTag mapping = new QuestionVersionTag();

            mapping.setQuestionVersionId(questionVersionId);
            mapping.setTagId(tagId);

            questionVersionTagRepository.save(mapping);
        }
    }
}
