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
@Table(name = "grade")
public class Grade {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "grade_id")
	private Long id;
	
	@Column(name = "grade_code", nullable = false, unique = true, length = 16)
    private String gradeCode;

	// Numeric rank (-1 = LKG, 0 = UKG, 1..12 = Grades 1..12) for range queries & sorting
	@Column(name = "grade_number", nullable = false, unique = true)
	private Integer gradeNumber;

	@Column(name = "grade_name", nullable = false, length = 50)
	private String gradeName;
	
	@Enumerated(EnumType.STRING)
    @Column(name = "grade_stage", nullable = false, length = 20)
    private GradeStage gradeStage;

	@Enumerated(EnumType.STRING)
    @Column(name="status", nullable = false, length = 20)
    private CatalogStatus status = CatalogStatus.DRAFT;
	
	@Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private Instant createdAt;
	
	@Column(name = "updated_at")
	@UpdateTimestamp
    private Instant updatedAt;

	public Grade() {
		super();
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getGradeCode() {
		return gradeCode;
	}

	public void setGradeCode(String gradeCode) {
		this.gradeCode = gradeCode;
	}


	public Integer getGradeNumber() {
		return gradeNumber;
	}

	public void setGradeNumber(Integer gradeNumber) {
		this.gradeNumber = gradeNumber;
	}

	public String getGradeName() {
		return gradeName;
	}

	public void setGradeName(String gradeName) {
		this.gradeName = gradeName;
	}
	

	public GradeStage getGradeStage() {
		return gradeStage;
	}

	public void setGradeStage(GradeStage gradeStage) {
		this.gradeStage = gradeStage;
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
