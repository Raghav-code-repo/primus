
package com.primus.content.service.questionbank;

import com.primus.content.dto.questionbank.request.CreateQuestionRequest;
import com.primus.content.dto.questionbank.response.QuestionMyReviewResponse;
import com.primus.content.dto.questionbank.response.QuestionMyReviewPageResponse;
import com.primus.content.dto.questionbank.response.QuestionPageResponse;
import com.primus.content.dto.questionbank.response.QuestionResponse;
import com.primus.content.dto.questionbank.response.QuestionDetailResponse;
import java.util.UUID;

public interface QuestionService {

	QuestionResponse createQuestion(
	        CreateQuestionRequest request,
	        UUID createdByUserId
	);

    QuestionResponse getQuestion(Long questionId);

    void deleteQuestion(Long questionId);

    QuestionPageResponse listQuestions(
            int page,
            int size,
            String search,
            String questionType,
            String status,
            String difficulty,
            String sortBy,
            String sortDir
    );
    QuestionDetailResponse getQuestionDetails(Long questionId);

    QuestionMyReviewPageResponse listMyReviews(
            UUID reviewerUserId,
            int page,
            int size,
            String search,
            String questionType,
            String difficulty,
            String sortBy,
            String sortDir
    );
}
