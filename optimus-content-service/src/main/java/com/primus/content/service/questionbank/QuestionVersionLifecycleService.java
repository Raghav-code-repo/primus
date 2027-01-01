
package com.primus.content.service.questionbank;

import com.primus.content.entity.questionbank.QuestionVersionReviewHistory;

import java.util.List;
import java.util.UUID;

public interface QuestionVersionLifecycleService {

    void submitVersion(
        Long questionVersionId,
        UUID actorUserId
    );

    void assignReviewer(
        Long questionVersionId,
        UUID reviewerUserId,
        UUID actorUserId
    );

    void startReview(
        Long questionVersionId,
        UUID actorUserId
    );

    void approveVersion(
        Long questionVersionId,
        String comments,
        UUID actorUserId
    );

    void rejectVersion(
        Long questionVersionId,
        String comments,
        UUID actorUserId
    );

    void requestRevision(
        Long questionVersionId,
        String comments,
        UUID actorUserId
    );

    void publishVersion(
        Long questionVersionId,
        String comments,
        UUID actorUserId
    );

    List<QuestionVersionReviewHistory> getWorkflowHistory(
        Long questionVersionId
    );

    List<QuestionVersionReviewHistory> getWorkflowHistoryForActor(
        Long questionVersionId,
        UUID actorUserId,
        boolean broadAccess
    );
}
