
package com.primus.content.service.questionbank;

import java.util.List;

import com.primus.content.entity.questionbank.QuestionTag;

public interface QuestionTagService {

    QuestionTag createTag(QuestionTag tag);

    QuestionTag getTag(Long tagId);

    List<QuestionTag> getAllTags();

    QuestionTag updateTag(Long tagId, QuestionTag tag);

    void deleteTag(Long tagId);
}
