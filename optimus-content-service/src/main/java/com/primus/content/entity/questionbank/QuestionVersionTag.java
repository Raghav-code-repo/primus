
package com.primus.content.entity.questionbank;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.io.Serializable;

@Entity
@Table(name = "question_version_tag")
@IdClass(QuestionVersionTagId.class)
@Getter
@Setter
@NoArgsConstructor
public class QuestionVersionTag {

    @Id
    @Column(name = "question_version_id")
    private Long questionVersionId;

    @Id
    @Column(name = "tag_id")
    private Long tagId;
    
    public Long getQuestionVersionId() {
        return questionVersionId;
    }

    public void setQuestionVersionId(Long questionVersionId) {
        this.questionVersionId = questionVersionId;
    }

    public Long getTagId() {
        return tagId;
    }

    public void setTagId(Long tagId) {
        this.tagId = tagId;
    }
}


