
package com.primus.content.repository.questionbank;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.primus.content.entity.questionbank.QuestionVersion;

public interface QuestionVersionRepository
        extends JpaRepository<QuestionVersion, Long> {

    Optional<QuestionVersion>
    findTopByQuestion_QuestionIdOrderByVersionNoDesc(Long questionId);

    List<QuestionVersion>
    findByQuestion_QuestionIdOrderByVersionNoDesc(Long questionId);
}
