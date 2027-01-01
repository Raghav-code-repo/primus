
package com.primus.content.service.questionbank;

import java.util.List;
import java.util.UUID;

import com.primus.content.dto.questionbank.response.QuestionWorkflowHistoryResponse;

public interface QuestionLifecycleService {

    void submitQuestion(Long questionId, UUID actorUserId);

    void assignReviewer(
            Long questionId,
            UUID reviewerUserId,
            UUID actorUserId);

    void startReview(Long questionId, UUID actorUserId);

    void approveQuestion(
            Long questionId,
            UUID actorUserId,
            String comments);

    void rejectQuestion(
            Long questionId,
            UUID actorUserId,
            String comments);

    void requestRevision(
            Long questionId,
            UUID actorUserId,
            String comments);

    void publishQuestion(
            Long questionId,
            UUID actorUserId,
            String comments);

    List<QuestionWorkflowHistoryResponse> getWorkflowHistory(Long questionId);
}
