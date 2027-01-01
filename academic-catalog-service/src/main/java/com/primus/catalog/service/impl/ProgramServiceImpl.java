package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.CreateProgramRequest;
import com.primus.catalog.dto.UpdateProgramRequest;
import com.primus.catalog.entity.Program;
import com.primus.catalog.entity.CatalogStatus;
import com.primus.catalog.exception.AcademicException;
import com.primus.catalog.mapper.ProgramMapper;
import com.primus.catalog.repository.CurriculumVersionRepository;
import com.primus.catalog.repository.ProgramRepository;
import com.primus.catalog.service.ProgramService;

@Service
public class ProgramServiceImpl implements ProgramService {
	
	private static final Logger log = LoggerFactory.getLogger(ProgramServiceImpl.class);
	private final ProgramRepository programRepository;
	private final CurriculumVersionRepository currVerrepository;
	
	public ProgramServiceImpl(ProgramRepository programRepository, CurriculumVersionRepository currVerrepository) {
		super();
		this.programRepository = programRepository;
		this.currVerrepository = currVerrepository;
	}

	@Override
	public List<Program> getAllPrograms() {
		List<Program> programs = programRepository.findAll();
        return programs;
	}

	@Override
	public Program getProgramById(Long id) {
		Program program = programRepository.findById(id).orElseThrow(() -> AcademicException.missing("Program does not exist with id: "+id));
        return program;
	}
	
	@Override
	public Program createProgram(CreateProgramRequest req) {
		validate(req);
		String acronym = req.programAcronym().trim().toUpperCase();
        Long seq = programRepository.getNextProgramSequence();
//      Format: PRG-BRD-CBSE-001
        String code = String.format("PRG-%s-%s-%03d", req.programCategory().getCode(), acronym, seq);
		Program Program = ProgramMapper.mapToProgram(req);
		Program.setProgramCode(code);
		Program savedProgram = programRepository.save(Program);
		return savedProgram;
	}

	@Override
	public Program updateProgram(Long id, UpdateProgramRequest updatedProgramReq) {
//		write validation logic to check if program to be udpated already exist or any other business logic here
		
		Program oldProgram = getProgramById(id);
		String sanitizedAcronym = updatedProgramReq.programAcronym().trim().toUpperCase();
		boolean structuralChangeRequested = !oldProgram.getProgramAcronym().equals(sanitizedAcronym) || oldProgram.getProgramCategory() != updatedProgramReq.programCategory();
		
		if (structuralChangeRequested) {
	        // 1. Enforce DRAFT-only rule for code-affecting fields
	        if (oldProgram.getStatus() != CatalogStatus.DRAFT) {
	        	throw AcademicException.conflict("Cannot modify acronym, category, or programCode once a Program is " + oldProgram.getStatus() + ".");
	        }

	        // 2. Enforce zero downstream usage (curriculum version might be using this program)
	        if (currVerrepository.existsByProgramId(oldProgram.getId())) {
	        	throw AcademicException.conflict("Cannot modify structural fields because this Program is already mapped to curriculum topics/courses.");
	        }

	        // 3. Preserve original sequence suffix and regenerate canonical programCode
	        String existingSeqSuffix = oldProgram.getProgramCode()
	                .substring(oldProgram.getProgramCode().lastIndexOf('-') + 1);
	        String regeneratedCode = String.format(
	                "PRG-%s-%s-%s",
	                updatedProgramReq.programCategory().getCode(),
	                sanitizedAcronym,
	                existingSeqSuffix
	        );

	        oldProgram.setProgramAcronym(sanitizedAcronym);
	        oldProgram.setProgramCategory(updatedProgramReq.programCategory());
	        oldProgram.setProgramCode(regeneratedCode);
	    }

	    // Display name can always be updated safely
		oldProgram.setProgramName(updatedProgramReq.programName().trim());
		oldProgram.setProgramDescription(updatedProgramReq.programDescription().trim());
	    return programRepository.save(oldProgram);
	}
	
	public Program activateProgram(Long programId) {
	    Program program = programRepository.findById(programId).orElseThrow(() -> AcademicException.missing("Program not found: " + programId));

	    if (program.getStatus() != CatalogStatus.DRAFT) {
	        throw AcademicException.conflict("Only DRAFT program can be activated.");
	    }
	    if (!currVerrepository.existsByProgramId(program.getId())) {
	        throw AcademicException.conflict("Cannot activate an empty Program with no mapped topics/courses.");
	    }

	    program.setStatus(CatalogStatus.ACTIVE);
	    return programRepository.save(program);
	}
	
	@Override
	public void deleteProgram(Long id) {
		String responseMesssage = null;
		Program program = getProgramById(id);
		if(isProgramInUse(program)) {
			responseMesssage = "Program:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, program.getProgramCode());
			log.info(responseMesssage);
			throw AcademicException.conflict(responseMesssage);
		}else {
			programRepository.deleteById(id);
			responseMesssage = "Program:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, program.getProgramCode());
			log.info(responseMesssage);
		}
		
	}
	
	@Override
	public Program findProgramByCode(String code) {
		Program program = programRepository.findProgramByProgramCode(code).orElseThrow(() -> AcademicException.missing("Program does not exist with name: " + code));
		return program;
	}

	private boolean isProgramInUse(Program program) {
		if (program.getStatus() != CatalogStatus.DRAFT) {
			return true;
		}
		if (currVerrepository.existsByProgramId(program.getId())) {
			return true;
		}
		return false;
	}
	
	private void validate(CreateProgramRequest dto) {
	}
	
	

}
