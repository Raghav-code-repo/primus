package com.primus.course.dto;

import java.util.UUID;

public class CurriculumMetadataResponse {


	private UUID curriculumVersionId;
    private String versionNo;
    private String status;

    // Program Details
    private Long programId;
    private String programCode;
    private String programCategory;
    private String programAcronym;
    private String programName;
    private String programStatus;

    // Grade Details
    private Long gradeId;
    private String gradeCode;
    private String gradeName;
    private Integer gradeNumber;
    private String gradeStatus;

    // Subject Details
    private Long subjectId;
    private String subjectCode;
    private String subjectName;
    private String subjectAcronym;
    private String subjectStatus;
	
	public UUID getCurriculumVersionId() {
		return curriculumVersionId;
	}
	public void setCurriculumVersionId(UUID curriculumVersionId) {
		this.curriculumVersionId = curriculumVersionId;
	}
	public String getVersionNo() {
		return versionNo;
	}
	public void setVersionNo(String versionNo) {
		this.versionNo = versionNo;
	}
	
	public String getStatus() {
		return status;
	}
	public void setStatus(String status) {
		this.status = status;
	}
	public Long getProgramId() {
		return programId;
	}
	public void setProgramId(Long programId) {
		this.programId = programId;
	}
	public String getProgramCode() {
		return programCode;
	}
	public void setProgramCode(String programCode) {
		this.programCode = programCode;
	}
	public String getProgramCategory() {
		return programCategory;
	}
	public void setProgramCategory(String programCategory) {
		this.programCategory = programCategory;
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
	public String getProgramStatus() {
		return programStatus;
	}
	public void setProgramStatus(String programStatus) {
		this.programStatus = programStatus;
	}
	public Long getGradeId() {
		return gradeId;
	}
	public void setGradeId(Long gradeId) {
		this.gradeId = gradeId;
	}
	public String getGradeCode() {
		return gradeCode;
	}
	public void setGradeCode(String gradeCode) {
		this.gradeCode = gradeCode;
	}
	public String getGradeName() {
		return gradeName;
	}
	public void setGradeName(String gradeName) {
		this.gradeName = gradeName;
	}
	public Integer getGradeNumber() {
		return gradeNumber;
	}
	public void setGradeNumber(Integer gradeNumber) {
		this.gradeNumber = gradeNumber;
	}
	public String getGradeStatus() {
		return gradeStatus;
	}
	public void setGradeStatus(String gradeStatus) {
		this.gradeStatus = gradeStatus;
	}
	public Long getSubjectId() {
		return subjectId;
	}
	public void setSubjectId(Long subjectId) {
		this.subjectId = subjectId;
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
	public String getSubjectAcronym() {
		return subjectAcronym;
	}
	public void setSubjectAcronym(String subjectAcronym) {
		this.subjectAcronym = subjectAcronym;
	}
	public String getSubjectStatus() {
		return subjectStatus;
	}
	public void setSubjectStatus(String subjectStatus) {
		this.subjectStatus = subjectStatus;
	}
    
    
}

