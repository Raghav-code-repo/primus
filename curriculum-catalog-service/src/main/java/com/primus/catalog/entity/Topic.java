package com.primus.catalog.entity;


import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name="topic")
public class Topic {
	
	@Id
	@GeneratedValue(strategy=GenerationType.IDENTITY)
	@Column(name = "topic_id")
	private Long id;
	
	
	@Column(name = "subject_id", nullable = false)
    private Long subjectId;
	
	@Column(name = "topic_code", nullable = false, unique = true)
	private String topicCode;
	
	@Column(name="topic_name", nullable = false)
	private String topicName;
	
	@Column(name = "topic_description", nullable = false)
	private String topicDescription;
	
	@Column(name = "is_active", nullable = false)
	private Boolean active;

	public Topic() {
		super();
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public Long getSubjectId() {
		return subjectId;
	}

	public void setSubjectId(Long subjectId) {
		this.subjectId = subjectId;
	}

	public String getTopicCode() {
		return topicCode;
	}

	public void setTopicCode(String topicCode) {
		this.topicCode = topicCode;
	}

	public String getTopicName() {
		return topicName;
	}

	public void setTopicName(String topicName) {
		this.topicName = topicName;
	}

	public String getTopicDescription() {
		return topicDescription;
	}

	public void setTopicDescription(String topicDescription) {
		this.topicDescription = topicDescription;
	}

	public Boolean getActive() {
		return active;
	}

	public void setActive(Boolean active) {
		this.active = active;
	}

	@Override
	public String toString() {
		return "Topic [id=" + id + ", subjectId=" + subjectId + ",topicCode"+topicCode+", topicName=" + topicName + ", active="+active+"]";
	}

}
