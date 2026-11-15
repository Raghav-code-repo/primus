package com.primus.catalog.entity;


import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name="subtopic")
public class Subtopic {
	
	@Id
	@GeneratedValue(strategy=GenerationType.IDENTITY)
	@Column(name = "subtopic_id")
	private Long id;
	
	
	@Column(name = "topic_id", nullable = false)
    private Long topicId;
	
	@Column(name = "subtopic_code", nullable = false, unique = true)
	private String subtopicCode;
	
	@Column(name="subtopic_name", nullable = false)
	private String subtopicName;
	
	@Column(name = "subtopic_description", nullable = false)
	private String subtopicDescription;
	
	@Column(name = "is_active", nullable = false)
	private Boolean active;

	public Subtopic() {
		super();
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public Long getTopicId() {
		return topicId;
	}

	public void setTopicId(Long topicId) {
		this.topicId = topicId;
	}

	public String getSubtopicCode() {
		return subtopicCode;
	}

	public void setSubtopicCode(String subtopicCode) {
		this.subtopicCode = subtopicCode;
	}

	public String getSubtopicName() {
		return subtopicName;
	}

	public void setSubtopicName(String subtopicName) {
		this.subtopicName = subtopicName;
	}

	public String getSubtopicDescription() {
		return subtopicDescription;
	}

	public void setSubtopicDescription(String subtopicDescription) {
		this.subtopicDescription = subtopicDescription;
	}

	public Boolean getActive() {
		return active;
	}

	public void setActive(Boolean active) {
		this.active = active;
	}

	@Override
	public String toString() {
		return "SubTopic [id=" + id + ", topic=" + topicId + ",subtopic_code"+ subtopicCode +", subtopicName=" + subtopicName + ", active="+active+"]";
	}
	

}
