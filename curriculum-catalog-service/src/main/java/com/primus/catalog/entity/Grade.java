package com.primus.catalog.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

	@Column(name = "grade_number", nullable = false, unique = true)
	private Integer gradeNumber;

	@Column(name = "grade_name", nullable = false)
	private String gradeName;

	@Column(name = "is_active", nullable = false)
	private boolean active;

	@Override
	public String toString() {
		return "Grade [id=" + id + ", gradeNumber=" + gradeNumber + ", gradeName=" + gradeName + ", active="+active+"]";
	}

	public Grade() {
		super();
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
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

	public boolean isActive() {
		return active;
	}

	public void setActive(boolean active) {
		this.active = active;
	}

}
