
package com.primus.content.entity.questionbank;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import tools.jackson.databind.JsonNode;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "question_answer")
@Getter
@Setter
@NoArgsConstructor
public class QuestionAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "question_answer_id")
    private Long questionAnswerId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_version_id", nullable = false)
    private QuestionVersion questionVersion;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "answer_data", columnDefinition = "jsonb", nullable = false)
    private JsonNode  answerData;

    @Column(columnDefinition = "TEXT")
    private String explanation;
    
    public Long getQuestionAnswerId() {
        return questionAnswerId;
    }

    public QuestionVersion getQuestionVersion() {
        return questionVersion;
    }

    public void setQuestionVersion(QuestionVersion questionVersion) {
        this.questionVersion = questionVersion;
    }

    public JsonNode  getAnswerData() {
        return answerData;
    }

    public void setAnswerData(JsonNode  answerData) {
        this.answerData = answerData;
    }

    public String getExplanation() {
        return explanation;
    }

    public void setExplanation(String explanation) {
        this.explanation = explanation;
    }
}
