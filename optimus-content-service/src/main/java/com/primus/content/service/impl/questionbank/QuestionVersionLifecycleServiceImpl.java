
package com.primus.content.service.impl.questionbank;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.primus.content.entity.questionbank.QuestionVersion;
import com.primus.content.entity.questionbank.QuestionVersionReviewHistory;
import com.primus.content.exception.ContentException;
import com.primus.content.repository.questionbank.QuestionVersionRepository;
import com.primus.content.repository.questionbank.QuestionVersionReviewHistoryRepository;
import com.primus.content.service.questionbank.QuestionVersionLifecycleService;

@Service
public class QuestionVersionLifecycleServiceImpl
        implements QuestionVersionLifecycleService {

    private final QuestionVersionRepository versionRepository;
    private final QuestionVersionReviewHistoryRepository historyRepository;

    public QuestionVersionLifecycleServiceImpl(
            QuestionVersionRepository versionRepository,
            QuestionVersionReviewHistoryRepository historyRepository) {

        this.versionRepository = versionRepository;
        this.historyRepository = historyRepository;
    }

    @Override
    @Transactional
    public void submitVersion(
            Long questionVersionId,
            UUID actorUserId) {

        QuestionVersion version = getVersion(questionVersionId);
        requireCreator(version, actorUserId);

        if (!"DRAFT".equals(version.getStatus())) {
            throw ContentException.conflict(
                    "Only DRAFT versions can be submitted");
        }

        version.setSubmittedAt(LocalDateTime.now());

        changeStatus(
                version,
                "SUBMITTED",
                "SUBMIT",
                actorUserId,
                null);
    }

    @Override
    @Transactional
    public void assignReviewer(
            Long questionVersionId,
            UUID reviewerUserId,
            UUID actorUserId) {

        QuestionVersion version = getVersion(questionVersionId);
        requireActor(actorUserId);

        if (!"SUBMITTED".equals(version.getStatus())) {
            throw ContentException.conflict(
                    "Reviewer can only be assigned to SUBMITTED versions");
        }

        if (reviewerUserId == null) {
            throw ContentException.bad(
                    "Reviewer user ID is required");
        }

        if (reviewerUserId.equals(actorUserId)) {
            throw ContentException.bad(
                    "A user cannot assign themselves as reviewer");
        }

        if (version.getCreatedByUserId() != null
                && version.getCreatedByUserId()
                        .equals(reviewerUserId.toString())) {

            throw ContentException.bad(
                    "The creator cannot be assigned as reviewer");
        }

        version.setAssignedReviewerUserId(
                reviewerUserId.toString());

        versionRepository.save(version);

        saveHistory(
                version,
                version.getStatus(),
                version.getStatus(),
                "ASSIGN_REVIEWER",
                actorUserId,
                reviewerUserId.toString(),
                null);
    }

    @Override
    @Transactional
    public void startReview(
            Long questionVersionId,
            UUID actorUserId) {

        QuestionVersion version = getVersion(questionVersionId);
        requireAssignedReviewer(version, actorUserId);

        if (!"SUBMITTED".equals(version.getStatus())) {
            throw ContentException.conflict(
                    "Only SUBMITTED versions can enter review");
        }

        changeStatus(
                version,
                "IN_REVIEW",
                "START_REVIEW",
                actorUserId,
                null);
    }

    @Override
    @Transactional
    public void approveVersion(
            Long questionVersionId,
            String comments,
            UUID actorUserId) {

        QuestionVersion version = getVersion(questionVersionId);
        requireAssignedReviewer(version, actorUserId);

        if (!"IN_REVIEW".equals(version.getStatus())) {
            throw ContentException.conflict(
                    "Only IN_REVIEW versions can be approved");
        }

        version.setReviewedByUserId(actorUserId.toString());
        version.setReviewedAt(LocalDateTime.now());

        changeStatus(
                version,
                "APPROVED",
                "APPROVE",
                actorUserId,
                comments);
    }

    @Override
    @Transactional
    public void rejectVersion(
            Long questionVersionId,
            String comments,
            UUID actorUserId) {

        QuestionVersion version = getVersion(questionVersionId);
        requireAssignedReviewer(version, actorUserId);
        requireComments(
                comments,
                "Rejection comments are required");

        if (!"IN_REVIEW".equals(version.getStatus())) {
            throw ContentException.conflict(
                    "Only IN_REVIEW versions can be rejected");
        }

        version.setReviewedByUserId(actorUserId.toString());
        version.setReviewedAt(LocalDateTime.now());

        changeStatus(
                version,
                "REJECTED",
                "REJECT",
                actorUserId,
                comments);
    }

    @Override
    @Transactional
    public void requestRevision(
            Long questionVersionId,
            String comments,
            UUID actorUserId) {

        QuestionVersion version = getVersion(questionVersionId);
        requireCreator(version, actorUserId);
        requireComments(
                comments,
                "Revision comments are required");

        if (!"REJECTED".equals(version.getStatus())) {
            throw ContentException.conflict(
                    "Only REJECTED versions can be returned for revision");
        }

        version.setAssignedReviewerUserId(null);
        version.setSubmittedAt(null);
        version.setReviewedByUserId(null);
        version.setReviewedAt(null);

        changeStatus(
                version,
                "DRAFT",
                "REQUEST_REVISION",
                actorUserId,
                comments);
    }

    @Override
    @Transactional
    public void publishVersion(
            Long questionVersionId,
            String comments,
            UUID actorUserId) {

        QuestionVersion version = getVersion(questionVersionId);
        requireActor(actorUserId);

        if (!"APPROVED".equals(version.getStatus())) {
            throw ContentException.conflict(
                    "Only APPROVED versions can be published");
        }

        version.setPublishedByUserId(actorUserId.toString());
        version.setPublishedAt(LocalDateTime.now());

        changeStatus(
                version,
                "PUBLISHED",
                "PUBLISH",
                actorUserId,
                comments);
    }

    @Override
    @Transactional(readOnly = true)
    public List<QuestionVersionReviewHistory> getWorkflowHistoryForActor(
            Long questionVersionId,
            UUID actorUserId,
            boolean broadAccess) {

        QuestionVersion version = versionRepository
                .findById(questionVersionId)
                .orElseThrow(() -> ContentException.missing(
                        "Question version not found: " + questionVersionId));

        assertCanView(version, actorUserId, broadAccess);

        return historyRepository
                .findByQuestionVersion_QuestionVersionIdOrderByCreatedAtDesc(
                        questionVersionId);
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

    @Override
    @Transactional(readOnly = true)
    public List<QuestionVersionReviewHistory> getWorkflowHistory(
            Long questionVersionId) {

        getVersion(questionVersionId);

        return historyRepository
                .findByQuestionVersion_QuestionVersionIdOrderByCreatedAtDesc(
                        questionVersionId);
    }

    private QuestionVersion getVersion(Long questionVersionId) {

        if (questionVersionId == null) {
            throw ContentException.bad(
                    "Question version ID is required");
        }

        return versionRepository.findById(questionVersionId)
                .orElseThrow(() ->
                        ContentException.missing(
                                "Question version not found: "
                                        + questionVersionId));
    }

    private void requireActor(UUID actorUserId) {

        if (actorUserId == null) {
            throw ContentException.forbidden(
                    "Authenticated user ID is required");
        }
    }

    private void requireCreator(
            QuestionVersion version,
            UUID actorUserId) {

        requireActor(actorUserId);

        if (version.getCreatedByUserId() == null
                || !version.getCreatedByUserId()
                        .equals(actorUserId.toString())) {

            throw ContentException.forbidden(
                    "Only the creator of this question version can perform this action");
        }
    }

    private void requireAssignedReviewer(
            QuestionVersion version,
            UUID actorUserId) {

        requireActor(actorUserId);

        String assignedReviewer =
                version.getAssignedReviewerUserId();

        if (assignedReviewer == null
                || !assignedReviewer.equals(actorUserId.toString())) {

            throw ContentException.forbidden(
                    "Only the assigned reviewer can perform this action");
        }

        if (version.getCreatedByUserId() != null
                && version.getCreatedByUserId()
                        .equals(actorUserId.toString())) {

            throw ContentException.forbidden(
                    "The creator cannot review their own question version");
        }
    }

    private void requireComments(
            String comments,
            String message) {

        if (comments == null || comments.isBlank()) {
            throw ContentException.bad(message);
        }
    }

    private void changeStatus(
            QuestionVersion version,
            String newStatus,
            String action,
            UUID actorUserId,
            String comments) {

        String previousStatus = version.getStatus();

        version.setStatus(newStatus);
        versionRepository.save(version);

        saveHistory(
                version,
                previousStatus,
                newStatus,
                action,
                actorUserId,
                version.getAssignedReviewerUserId(),
                comments);
    }

    private void saveHistory(
            QuestionVersion version,
            String previousStatus,
            String newStatus,
            String action,
            UUID actorUserId,
            String assignedReviewerUserId,
            String comments) {

        QuestionVersionReviewHistory history =
                new QuestionVersionReviewHistory();

        history.setQuestionVersion(version);
        history.setPreviousStatus(previousStatus);
        history.setNewStatus(newStatus);
        history.setAction(action);
        history.setPerformedByUserId(actorUserId.toString());
        history.setAssignedReviewerUserId(assignedReviewerUserId);
        history.setComments(comments);

        historyRepository.save(history);
    }
}
