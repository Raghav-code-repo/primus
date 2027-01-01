

package com.primus.content.repository.questionbank;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.primus.content.entity.questionbank.*;

@Repository
public interface QuestionVersionTagRepository
        extends JpaRepository<QuestionVersionTag, QuestionVersionTagId> {

    List<QuestionVersionTag> findByQuestionVersionId(Long questionVersionId);

    void deleteByQuestionVersionId(Long questionVersionId);
}