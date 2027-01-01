
package com.primus.content.service.impl.questionbank;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.primus.content.dto.questionbank.response.QuestionWorkflowHistoryResponse;
import com.primus.content.entity.questionbank.Question;
import com.primus.content.entity.questionbank.QuestionReviewHistory;
import com.primus.content.entity.questionbank.QuestionStatus;
import com.primus.content.exception.ContentException;
import com.primus.content.repository.questionbank.QuestionRepository;
import com.primus.content.repository.questionbank.QuestionReviewHistoryRepository;
import com.primus.content.service.questionbank.QuestionLifecycleService;

@Service
public class QuestionLifecycleServiceImpl
        implements QuestionLifecycleService {

    private final QuestionRepository questionRepository;
    private final QuestionReviewHistoryRepository historyRepository;

    public QuestionLifecycleServiceImpl(
            QuestionRepository questionRepository,
            QuestionReviewHistoryRepository historyRepository) {

        this.questionRepository = questionRepository;
        this.historyRepository = historyRepository;
    }

    @Override
    @Transactional
    public void submitQuestion(Long questionId, UUID actorUserId) {

        Question question = getQuestion(questionId);
        requireActor(actorUserId);

        if (!QuestionStatus.DRAFT.equals(question.getStatus())) {
            throw ContentException.conflict(
                    "Only DRAFT questions can be submitted");
        }

        changeStatus(
                question,
                QuestionStatus.SUBMITTED,
                "SUBMIT",
                actorUserId,
                null);
    }

    @Override
    @Transactional
    public void assignReviewer(
            Long questionId,
            UUID reviewerUserId,
            UUID actorUserId) {

        Question question = getQuestion(questionId);
        requireActor(actorUserId);

        if (!QuestionStatus.SUBMITTED.equals(question.getStatus())) {
            throw ContentException.conflict(
                    "Reviewer can only be assigned to SUBMITTED questions");
        }

        if (reviewerUserId == null) {
            throw ContentException.bad("Reviewer user ID is required");
        }

        if (reviewerUserId.equals(actorUserId)) {
            throw ContentException.bad(
                    "A user cannot assign themselves as reviewer");
        }

        question.setAssignedReviewerUserId(reviewerUserId.toString());
        questionRepository.save(question);

        saveHistory(
                question,
                question.getStatus(),
                question.getStatus(),
                "ASSIGN_REVIEWER",
                actorUserId,
                reviewerUserId.toString(),
                null);
    }

    @Override
    @Transactional
    public void startReview(Long questionId, UUID actorUserId) {

        Question question = getQuestion(questionId);
        requireAssignedReviewer(question, actorUserId);

        if (!QuestionStatus.SUBMITTED.equals(question.getStatus())) {
            throw ContentException.conflict(
                    "Only SUBMITTED questions can enter review");
        }

        changeStatus(
                question,
                QuestionStatus.IN_REVIEW,
                "START_REVIEW",
                actorUserId,
                null);
    }

    @Override
    @Transactional
    public void approveQuestion(
            Long questionId,
            UUID actorUserId,
            String comments) {

        Question question = getQuestion(questionId);
        requireAssignedReviewer(question, actorUserId);

        if (!QuestionStatus.IN_REVIEW.equals(question.getStatus())) {
            throw ContentException.conflict(
                    "Only IN_REVIEW questions can be approved");
        }

        changeStatus(
                question,
                QuestionStatus.APPROVED,
                "APPROVE",
                actorUserId,
                comments);
    }

    @Override
    @Transactional
    public void rejectQuestion(
            Long questionId,
            UUID actorUserId,
            String comments) {

        Question question = getQuestion(questionId);
        requireAssignedReviewer(question, actorUserId);
        requireComments(comments, "Rejection comments are required");

        if (!QuestionStatus.IN_REVIEW.equals(question.getStatus())) {
            throw ContentException.conflict(
                    "Only IN_REVIEW questions can be rejected");
        }

        changeStatus(
                question,
                QuestionStatus.REJECTED,
                "REJECT",
                actorUserId,
                comments);
    }

    @Override
    @Transactional
    public void requestRevision(
            Long questionId,
            UUID actorUserId,
            String comments) {

        Question question = getQuestion(questionId);
        requireActor(actorUserId);
        requireComments(comments, "Revision comments are required");

        if (!QuestionStatus.REJECTED.equals(question.getStatus())) {
            throw ContentException.conflict(
                    "Only REJECTED questions can be returned for revision");
        }

        if (question.getCreatedByUserId() == null
                || !question.getCreatedByUserId().equals(actorUserId.toString())) {
            throw ContentException.forbidden(
                    "Only the question creator can request revision");
        }

        changeStatus(
                question,
                QuestionStatus.DRAFT,
                "REQUEST_REVISION",
                actorUserId,
                comments);
    }

    @Override
    @Transactional
    public void publishQuestion(
            Long questionId,
            UUID actorUserId,
            String comments) {

        Question question = getQuestion(questionId);
        requireActor(actorUserId);

        if (!QuestionStatus.APPROVED.equals(question.getStatus())) {
            throw ContentException.conflict(
                    "Only APPROVED questions can be published");
        }

        changeStatus(
                question,
                QuestionStatus.PUBLISHED,
                "PUBLISH",
                actorUserId,
                comments);
    }

    @Override
    @Transactional(readOnly = true)
    public List<QuestionWorkflowHistoryResponse> getWorkflowHistory(
            Long questionId) {

        getQuestion(questionId);

        return historyRepository
                .findByQuestion_QuestionIdOrderByCreatedAtDesc(questionId)
                .stream()
                .map(history -> new QuestionWorkflowHistoryResponse(
                        history.getReviewHistoryId(),
                        history.getQuestion().getQuestionId(),
                        history.getPreviousStatus(),
                        history.getNewStatus(),
                        history.getAction(),
                        history.getPerformedByUserId(),
                        history.getAssignedReviewerUserId(),
                        history.getComments(),
                        history.getCreatedAt()))
                .toList();
    }

    private Question getQuestion(Long questionId) {

        if (questionId == null) {
            throw ContentException.bad("Question ID is required");
        }

        return questionRepository.findById(questionId)
                .orElseThrow(() ->
                        ContentException.missing(
                                "Question not found: " + questionId));
    }

    private void requireActor(UUID actorUserId) {

        if (actorUserId == null) {
            throw ContentException.forbidden(
                    "Authenticated user ID is required");
        }
    }

    private void requireAssignedReviewer(
            Question question,
            UUID actorUserId) {

        requireActor(actorUserId);

        String assignedReviewer =
                question.getAssignedReviewerUserId();

        if (assignedReviewer == null
                || !assignedReviewer.equals(actorUserId.toString())) {

            throw ContentException.forbidden(
                    "Only the assigned reviewer can perform this action");
        }
    }

    private void requireComments(String comments, String message) {

        if (comments == null || comments.isBlank()) {
            throw ContentException.bad(message);
        }
    }

    private void changeStatus(
            Question question,
            String newStatus,
            String action,
            UUID actorUserId,
            String comments) {

        String previousStatus = question.getStatus();

        question.setStatus(newStatus);
        questionRepository.save(question);

        saveHistory(
                question,
                previousStatus,
                newStatus,
                action,
                actorUserId,
                question.getAssignedReviewerUserId(),
                comments);
    }

    private void saveHistory(
            Question question,
            String previousStatus,
            String newStatus,
            String action,
            UUID actorUserId,
            String assignedReviewerUserId,
            String comments) {

        QuestionReviewHistory history = new QuestionReviewHistory();

        history.setQuestion(question);
        history.setPreviousStatus(previousStatus);
        history.setNewStatus(newStatus);
        history.setAction(action);

        // New workflow actions use Identity UUIDs.
        history.setPerformedBy(null);
        history.setPerformedByUserId(actorUserId.toString());

        history.setAssignedReviewerId(null);
        history.setAssignedReviewerUserId(assignedReviewerUserId);

        history.setComments(comments);

        historyRepository.save(history);
    }
}
