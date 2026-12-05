package com.primus.catalog.entity;

import java.time.Instant;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name="subject")
public class Subject {
	
	@Id
	@GeneratedValue(strategy=GenerationType.IDENTITY)
	@Column(name = "subject_id")
	private Long id;
	
	@Column(name = "subject_code", nullable = false, unique = true, updatable = false, length = 32)
    private String subjectCode;
	
	@Column(name="subject_name", nullable = false, length = 100)
	private String subjectName;
	
	// Canonical 3-4 letter acronym reused automatically by TopicCode & ContentCode generators such as SCI, MATH, ENG, HIST
    @Column(name="subject_acronym", nullable = false, unique = true, length = 4)
    private String subjectAcronym;
    
    @Enumerated(EnumType.STRING)
    @Column(name="subject_stream", nullable = false, length = 20)
    private AcademicStream subjectStream;
	
	@Column(name="subject_description", nullable = false)
	private String subjectDescription;
	
	@Enumerated(EnumType.STRING)
    @Column(name="status", nullable = false, length = 20)
    private CatalogStatus status = CatalogStatus.DRAFT;
	
	@Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private Instant createdAt;
	
	@Column(name = "updated_at")
	@UpdateTimestamp
    private Instant updatedAt;

	public Subject() {
		super();
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getSubjectCode() {
		return subjectCode;
	}

	public void setSubjectCode(String subjectCode) {
		this.subjectCode = subjectCode;
	}

	public String getSubjectName() {
		return subjectName;
	}

	public void setSubjectName(String subjectName) {
		this.subjectName = subjectName;
	}

	public String getSubjectDescription() {
		return subjectDescription;
	}

	public void setSubjectDescription(String subjectDescription) {
		this.subjectDescription = subjectDescription;
	}

	public String getSubjectAcronym() {
		return subjectAcronym;
	}

	public void setSubjectAcronym(String subjectAcronym) {
		this.subjectAcronym = subjectAcronym;
	}

	public AcademicStream getSubjectStream() {
		return subjectStream;
	}

	public void setSubjectStream(AcademicStream subjectStream) {
		this.subjectStream = subjectStream;
	}

	public CatalogStatus getStatus() {
		return status;
	}

	public void setStatus(CatalogStatus status) {
		this.status = status;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public void setCreatedAt(Instant createdAt) {
		this.createdAt = createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

	public void setUpdatedAt(Instant updatedAt) {
		this.updatedAt = updatedAt;
	}
	
	
	
	
	

}
