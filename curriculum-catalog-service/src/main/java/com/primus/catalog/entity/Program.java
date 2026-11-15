package com.primus.catalog.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

	@Column(name = "program_code", nullable = false, unique = true)
	private String programCode;

	@Column(name = "program_name", nullable = false)
	private String programName;

	@Column(name = "progrgam_description")
	private String programDescription;

	@Column(name = "is_active", nullable = false)
	private boolean active;

	public Program() {
		super();
	}

	public Program(Long program_id, String programCode, String programName, String description, boolean is_active) {
		super();
		this.id = program_id;
		this.programCode = programCode;
		this.programName = programName;
		this.programDescription = description;
		this.active = is_active;
	}

	public Long getId() {
		return id;
	}

	public void setId(Long program_id) {
		this.id = program_id;
	}

	public String getProgramCode() {
		return programCode;
	}

	public void setProgramCode(String programCode) {
		this.programCode = programCode;
	}

	public String getProgramName() {
		return programName;
	}

	public void setProgramName(String programName) {
		this.programName = programName;
	}

	public String getDescription() {
		return programDescription;
	}

	public void setDescription(String description) {
		this.programDescription = description;
	}

	public boolean isActive() {
		return active;
	}

	public void setActive(boolean active) {
		this.active = active;
	}

}
