
package com.primus.content.entity.questionbank;

import java.util.UUID;

import jakarta.persistence.*;

@Entity
@Table(name = "question_curriculum_subtopic")
@IdClass(QuestionCurriculumSubtopicId.class)
public class QuestionCurriculumSubtopic {

    @Id
    @Column(name = "question_id")
    private Long questionId;

    @Id
    @Column(name = "curriculum_subtopic_id")
    private UUID curriculumSubtopicId;

    // Default constructor
    public QuestionCurriculumSubtopic() {
    }

    // Getters and Setters

    public Long getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Long questionId) {
        this.questionId = questionId;
    }

    public UUID getCurriculumSubtopicId() {
        return curriculumSubtopicId;
    }

    public void setCurriculumSubtopicId(UUID curriculumSubtopicId) {
        this.curriculumSubtopicId = curriculumSubtopicId;
    }
}
