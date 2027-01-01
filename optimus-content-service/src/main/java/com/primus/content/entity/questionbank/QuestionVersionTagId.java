package com.primus.content.entity.questionbank;

import java.io.Serializable;

public class QuestionVersionTagId implements Serializable {

    private Long questionVersionId;
    private Long tagId;

    public QuestionVersionTagId() {}

    public QuestionVersionTagId(Long questionVersionId, Long tagId) {
        this.questionVersionId = questionVersionId;
        this.tagId = tagId;
    }

    @Override
    public boolean equals(Object obj) {
        if (this == obj) return true;
        if (!(obj instanceof QuestionVersionTagId other)) return false;

        return java.util.Objects.equals(questionVersionId, other.questionVersionId)
            && java.util.Objects.equals(tagId, other.tagId);
    }

    @Override
    public int hashCode() {
        return java.util.Objects.hash(questionVersionId, tagId);
    }
}