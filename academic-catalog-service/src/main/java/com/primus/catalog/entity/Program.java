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
@Table(name = "program")
public class Program {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "program_id")
	private Long id;

	@Column(name = "program_code", nullable = false, unique = true, length = 32)
	private String programCode;
	
	@Enumerated(EnumType.STRING)
    @Column(name = "program_category", nullable = false, length = 20)
    private ProgramCategory programCategory;
	
	@Column(name="program_acronym", nullable = false, length = 6)
	private String programAcronym;

	@Column(name = "program_name", nullable = false, length = 100)
	private String programName;

	@Column(name = "program_description", length = 255)
	private String programDescription;

	@Enumerated(EnumType.STRING)
    @Column(name="status", nullable = false, length = 20)
    private CatalogStatus status = CatalogStatus.DRAFT;
	
	@Column(name = "created_at", nullable = false, updatable = false)
	@CreationTimestamp
	private Instant createdAt;
	
	@Column(name = "updated_at")
	@UpdateTimestamp
    private Instant updatedAt;


	public Program() {
		super();
	}


	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getProgramCode() {
		return programCode;
	}

	public void setProgramCode(String programCode) {
		this.programCode = programCode;
	}

	public String getProgramAcronym() {
		return programAcronym;
	}

	public void setProgramAcronym(String programAcronym) {
		this.programAcronym = programAcronym;
	}

	public String getProgramName() {
		return programName;
	}

	public void setProgramName(String programName) {
		this.programName = programName;
	}

	public ProgramCategory getProgramCategory() {
		return programCategory;
	}

	public void setProgramCategory(ProgramCategory programCategory) {
		this.programCategory = programCategory;
	}

	public String getProgramDescription() {
		return programDescription;
	}

	public void setProgramDescription(String programDescription) {
		this.programDescription = programDescription;
	}

	public CatalogStatus getStatus() {
		return status;
	}

	public void setStatus(CatalogStatus programStatus) {
		this.status = programStatus;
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
