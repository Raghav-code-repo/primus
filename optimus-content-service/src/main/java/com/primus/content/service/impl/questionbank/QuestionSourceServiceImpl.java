
package com.primus.content.service.impl.questionbank;

import com.primus.content.dto.questionbank.request.CreateQuestionSourceRequest;
import com.primus.content.dto.questionbank.response.QuestionSourceResponse;
import com.primus.content.entity.questionbank.Question;
import com.primus.content.entity.questionbank.QuestionSource;
import com.primus.content.repository.questionbank.QuestionRepository;
import com.primus.content.repository.questionbank.QuestionSourceRepository;
import com.primus.content.service.questionbank.QuestionSourceService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class QuestionSourceServiceImpl implements QuestionSourceService {

    private final QuestionRepository questionRepository;
    private final QuestionSourceRepository questionSourceRepository;

    public QuestionSourceServiceImpl(
            QuestionRepository questionRepository,
            QuestionSourceRepository questionSourceRepository) {

        this.questionRepository = questionRepository;
        this.questionSourceRepository = questionSourceRepository;
    }

    @Override
    @Transactional
    public QuestionSourceResponse createSource(
            Long questionId,
            CreateQuestionSourceRequest request) {

        Question question = questionRepository.findById(questionId)
                .orElseThrow(() ->
                    new IllegalArgumentException(
                        "Question not found: " + questionId));

        QuestionSource source = new QuestionSource();

        source.setQuestion(question);
        source.setSourceDetails(request.sourceDetails());
        source.setUsageRights(request.usageRights());

        QuestionSource savedSource =
                questionSourceRepository.save(source);

        return mapToResponse(savedSource);
    }

    @Override
    @Transactional(readOnly = true)
    public List<QuestionSourceResponse> getSources(Long questionId) {

        if (!questionRepository.existsById(questionId)) {
            throw new IllegalArgumentException(
                "Question not found: " + questionId);
        }

        return questionSourceRepository
                .findByQuestionQuestionId(questionId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional
    public void deleteSource(Long questionId, Long sourceId) {

        QuestionSource source = questionSourceRepository
                .findByQuestion_QuestionIdAndQuestionSourceId(
                    questionId,
                    sourceId
                )
                .orElseThrow(() ->
                    new IllegalArgumentException(
                        "Question source not found: " + sourceId
                        + " for question: " + questionId));

        questionSourceRepository.delete(source);
    }

    private QuestionSourceResponse mapToResponse(
            QuestionSource source) {

        QuestionSourceResponse response =
                new QuestionSourceResponse();

        response.setQuestionSourceId(source.getQuestionSourceId());
        response.setSourceDetails(source.getSourceDetails());
        response.setUsageRights(source.getUsageRights());

        return response;
    }
}
