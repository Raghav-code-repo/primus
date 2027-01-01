package com.primus.content.repository.questionbank;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.content.entity.questionbank.QuestionAnswer;

public interface QuestionAnswerRepository
        extends JpaRepository<QuestionAnswer, Long> {

    List<QuestionAnswer>
    findByQuestionVersion_QuestionVersionId(Long questionVersionId);
}