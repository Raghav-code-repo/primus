package com.primus.catalog.dto;

import com.primus.catalog.entity.ProgramCategory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateProgramRequest(
//		Program Category: Classifies the nature of the program (BOARD = School Board like CBSE/ICSE, COMPETITIVE = Competitive Exam/Olympiad like NMTC/IMO, CERTIFICATION = Skill Certification
		@NotNull(message = "Program category is required")
		ProgramCategory programCategory,
		
//		Captures the short name of the curriculum or exam (CBSE, ICSE, NMTC, JEE)-3–6 uppercase letters.
		@NotBlank(message = "Acronym must be 3-6 alphanumeric characters") 
		String programAcronym,
		
		@NotBlank(message = "Program name is required")
		@Size(min = 3, max = 100)
		String programName,

		String programDescription) {
}