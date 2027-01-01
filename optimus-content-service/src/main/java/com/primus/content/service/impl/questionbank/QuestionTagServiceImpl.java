
package com.primus.content.service.impl.questionbank;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.primus.content.entity.questionbank.QuestionTag;
import com.primus.content.repository.questionbank.QuestionTagRepository;
import com.primus.content.service.questionbank.QuestionTagService;

@Service
@Transactional
public class QuestionTagServiceImpl implements QuestionTagService {

    private final QuestionTagRepository questionTagRepository;

    public QuestionTagServiceImpl(
            QuestionTagRepository questionTagRepository) {
        this.questionTagRepository = questionTagRepository;
    }

    @Override
    public QuestionTag createTag(QuestionTag tag) {

        if (tag == null) {
            throw new IllegalArgumentException("Tag request cannot be null");
        }

        if (tag.getTagName() == null || tag.getTagName().isBlank()) {
            throw new IllegalArgumentException("Tag name is required");
        }

        tag.setTagName(tag.getTagName().trim());

        return questionTagRepository.save(tag);
    }

    @Override
    @Transactional(readOnly = true)
    public QuestionTag getTag(Long tagId) {

        return questionTagRepository.findById(tagId)
                .orElseThrow(() -> new RuntimeException(
                        "Question tag not found: " + tagId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<QuestionTag> getAllTags() {

        return questionTagRepository.findAll();
    }

    @Override
    public QuestionTag updateTag(Long tagId, QuestionTag request) {

        QuestionTag existingTag = getTag(tagId);

        if (request == null) {
            throw new IllegalArgumentException("Tag request cannot be null");
        }

        if (request.getTagName() == null || request.getTagName().isBlank()) {
            throw new IllegalArgumentException("Tag name is required");
        }

        existingTag.setTagName(request.getTagName().trim());

        return questionTagRepository.save(existingTag);
    }

    @Override
    public void deleteTag(Long tagId) {

        QuestionTag existingTag = getTag(tagId);

        questionTagRepository.delete(existingTag);
    }
}
