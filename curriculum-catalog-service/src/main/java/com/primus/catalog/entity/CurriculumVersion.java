package com.primus.catalog.entity;

import java.time.Instant;
import java.util.UUID;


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
    private Integer versionNo;
    
    @Column(name = "version_name", nullable = false)
    private String versionName;
    
	@Column(name = "effective_from", nullable = false)
	private java.time.LocalDate effectiveFrom;
	
	@Column(name = "effective_to", nullable = false)
	private java.time.LocalDate effectiveTo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private CurriculumVersionStatus status;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    public CurriculumVersion() {
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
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

	public Integer getVersionNo() {
		return versionNo;
	}

	public void setVersionNo(Integer versionNo) {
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
    
    @Override
    public boolean equals(Object obj) {
        if (this == obj) {
            return true;
        }

        // 2. Null and Class check: Is the other object null or a different type?
        if (obj == null || getClass() != obj.getClass()) {
            return false;
        }

        // 3. Cast the object to your specific type
        CurriculumVersion other = (CurriculumVersion) obj;

        // 4. Field comparison: Compare all significant fields
        return this.programId == other.programId &&
        		this.gradeId == other.gradeId &&
        		this.subjectId == other.subjectId &&
        		this.versionNo == other.versionNo;
    }
}

