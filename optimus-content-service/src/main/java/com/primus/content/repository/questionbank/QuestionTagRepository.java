package com.primus.content.repository.questionbank;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.primus.content.entity.questionbank.QuestionTag;
import com.primus.content.entity.questionbank.QuestionVersionTag;

/*
 * public interface QuestionTagRepository extends JpaRepository<QuestionTag,
 * Long> {
 * 
 * Optional<QuestionTag> findByTagNameIgnoreCase(String tagName);
 * 
 * List<QuestionVersionTag> findByQuestionVersionId(Long questionVersionId); }
 */



@Repository
public interface QuestionTagRepository
        extends JpaRepository<QuestionTag, Long> {

    // Add tag-specific queries here if required.
    // Example:
    // Optional<QuestionTag> findByTagName(String tagName);
}
