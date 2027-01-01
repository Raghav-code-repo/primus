
package com.primus.content.service.questionbank;

import com.primus.content.dto.questionbank.request.CreateQuestionSourceRequest;
import com.primus.content.dto.questionbank.response.QuestionSourceResponse;

import java.util.List;

public interface QuestionSourceService {

    QuestionSourceResponse createSource(
        Long questionId,
        CreateQuestionSourceRequest request
    );

    List<QuestionSourceResponse> getSources(Long questionId);

    void deleteSource(Long questionId, Long sourceId);
}
