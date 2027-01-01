package com.primus.content.entity.questionbank;

import java.io.Serializable;
import java.util.UUID;

public class QuestionCurriculumSubtopicId implements Serializable {

    private Long questionId;
    private UUID curriculumSubtopicId;

    public QuestionCurriculumSubtopicId() {}

    public QuestionCurriculumSubtopicId(
            Long questionId, UUID curriculumSubtopicId) {
        this.questionId = questionId;
        this.curriculumSubtopicId = curriculumSubtopicId;
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) return true;
        if (!(obj instanceof QuestionCurriculumSubtopicId other)) return false;

        return java.util.Objects.equals(questionId, other.questionId)
            && java.util.Objects.equals(
                curriculumSubtopicId, other.curriculumSubtopicId);
    }

    @Override
    public int hashCode() {
        return java.util.Objects.hash(questionId, curriculumSubtopicId);
    }
}
