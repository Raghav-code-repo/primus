package com.primus.catalog.entity;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.*;


@Entity
@Table(name = "curriculum_version")
public class CurriculumVersion {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "curriculum_version_id")
    private UUID id;

    @Column(name = "program_id", nullable = false)
    private Long programId;

    @Column(name = "grade_id", nullable = false)
    private Long gradeId;

    @Column(name = "subject_id", nullable = false)
    private Long subjectId;

    @Column(name = "version_no", nullable = false)
    private String versionNo;
    
    @Column(name = "version_name", nullable = false)
    private String versionName;
    
	@Column(name = "effective_from", nullable = false)
	private java.time.LocalDate effectiveFrom;
	
	@Column(name = "effective_to", nullable = false)
	private java.time.LocalDate effectiveTo;

    @Enumerated(EnumType.STRING)
    @Column(name ="status", nullable = false, length = 20)
    private CurriculumVersionStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private Instant createdAt;
	
	@Column(name = "updated_at")
	@UpdateTimestamp
    private Instant updatedAt;

    public CurriculumVersion() {
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    

	

	public Long getProgramId() {
		return programId;
	}

	public void setProgramId(Long programId) {
		this.programId = programId;
	}

	public Long getGradeId() {
		return gradeId;
	}

	public void setGradeId(Long gradeId) {
		this.gradeId = gradeId;
	}

	public Long getSubjectId() {
		return subjectId;
	}

	public void setSubjectId(Long subjectId) {
		this.subjectId = subjectId;
	}

	public String getVersionNo() {
		return versionNo;
	}

	public void setVersionNo(String versionNo) {
		this.versionNo = versionNo;
	}

	public String getVersionName() {
		return versionName;
	}

	public void setVersionName(String versionName) {
		this.versionName = versionName;
	}

	public java.time.LocalDate getEffectiveFrom() {
		return effectiveFrom;
	}

	public void setEffectiveFrom(java.time.LocalDate effectiveFrom) {
		this.effectiveFrom = effectiveFrom;
	}

	public java.time.LocalDate getEffectiveTo() {
		return effectiveTo;
	}

	public void setEffectiveTo(java.time.LocalDate effectiveTo) {
		this.effectiveTo = effectiveTo;
	}

	public CurriculumVersionStatus getStatus() {
		return status;
	}

	public void setStatus(CurriculumVersionStatus status) {
		this.status = status;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

	public void setCreatedAt(Instant createdAt) {
		this.createdAt = createdAt;
	}

	public void setUpdatedAt(Instant updatedAt) {
		this.updatedAt = updatedAt;
	}
    
}

