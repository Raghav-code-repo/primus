
package com.primus.content.service.questionbank;

import java.util.List;

import com.primus.content.dto.questionbank.request.CreateQuestionVersionRequest;
import com.primus.content.dto.questionbank.request.UpdateQuestionVersionRequest;
import com.primus.content.dto.questionbank.response.QuestionVersionResponse;

import java.util.UUID;


public interface QuestionVersionService {

    QuestionVersionResponse createVersion(
            Long questionId,
            CreateQuestionVersionRequest request,
            UUID actorUserId
    );

    QuestionVersionResponse getVersion(Long questionVersionId);

    QuestionVersionResponse getVersionForActor(
            Long questionVersionId,
            UUID actorUserId,
            boolean broadAccess);

    List<QuestionVersionResponse> getVersionsByQuestionId(Long questionId);

    QuestionVersionResponse updateVersion(
            Long questionVersionId,
            UpdateQuestionVersionRequest request,
            UUID actorUserId
    );
}
