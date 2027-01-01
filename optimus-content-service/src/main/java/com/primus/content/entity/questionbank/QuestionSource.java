
package com.primus.content.entity.questionbank;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "question_source")
@Getter
@Setter
@NoArgsConstructor
public class QuestionSource {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "question_source_id")
    private Long questionSourceId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(name = "source_details", columnDefinition = "TEXT")
    private String sourceDetails;

    @Column(name = "usage_rights", length = 100)
    private String usageRights;
    
    public Long getQuestionSourceId() {
        return questionSourceId;
    }
 

    public String getSourceDetails() {
        return sourceDetails;
    }

    public String getUsageRights() {
        return usageRights;
    }
    
    public void setQuestion(Question question) {
        this.question = question;
    }

    public void setSourceDetails(String sourceDetails) {
        this.sourceDetails = sourceDetails;
    }

    public void setUsageRights(String usageRights) {
        this.usageRights = usageRights;
    }
}
