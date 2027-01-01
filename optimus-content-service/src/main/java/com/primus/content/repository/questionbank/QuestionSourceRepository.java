
package com.primus.content.repository.questionbank;

import com.primus.content.entity.questionbank.QuestionSource;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuestionSourceRepository
        extends JpaRepository<QuestionSource, Long> {

    List<QuestionSource> findByQuestionQuestionId(Long questionId);

    Optional<QuestionSource>
        findByQuestion_QuestionIdAndQuestionSourceId(
            Long questionId,
            Long questionSourceId
        );
}
