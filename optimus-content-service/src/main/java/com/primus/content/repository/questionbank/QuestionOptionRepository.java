
package com.primus.content.repository.questionbank;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.content.entity.questionbank.QuestionOption;

public interface QuestionOptionRepository
        extends JpaRepository<QuestionOption, Long> {

    List<QuestionOption> findByQuestionVersion_QuestionVersionId(
            Long questionVersionId);

    void deleteByQuestionVersion_QuestionVersionId(
            Long questionVersionId);
}
