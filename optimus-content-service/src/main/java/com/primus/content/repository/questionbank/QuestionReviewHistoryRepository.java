package com.primus.content.repository.questionbank;

import com.primus.content.entity.questionbank.QuestionReviewHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface QuestionReviewHistoryRepository
        extends JpaRepository<QuestionReviewHistory, Long> {

    List<QuestionReviewHistory>
        findByQuestion_QuestionIdOrderByCreatedAtDesc(Long questionId);
}