
package com.primus.content.repository.questionbank;

import com.primus.content.entity.questionbank.QuestionVersionReviewHistory;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuestionVersionReviewHistoryRepository
        extends JpaRepository<QuestionVersionReviewHistory, Long> {

    List<QuestionVersionReviewHistory>
        findByQuestionVersion_QuestionVersionIdOrderByCreatedAtDesc(
            Long questionVersionId
        );
}
