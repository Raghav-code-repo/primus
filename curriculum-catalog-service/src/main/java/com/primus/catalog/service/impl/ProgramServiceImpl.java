package com.primus.catalog.service.impl;

import java.text.MessageFormat;
import java.util.List;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.catalog.dto.ProgramDto;
import com.primus.catalog.entity.Program;
import com.primus.catalog.exception.ProgramInUseException;
import com.primus.catalog.exception.ResourceNotFoundException;
import com.primus.catalog.mapper.ProgramMapper;
import com.primus.catalog.repository.ProgramRepository;
import com.primus.catalog.service.ProgramService;

@Service
public class ProgramServiceImpl implements ProgramService {
	
	private static final Logger log = LoggerFactory.getLogger(ProgramServiceImpl.class);
	private final ProgramRepository programRepository;
	
	public ProgramServiceImpl(ProgramRepository programRepository) {
		super();
		this.programRepository = programRepository;
	}

	@Override
	public List<ProgramDto> getAllPrograms() {
		List<Program> Programs = programRepository.findAll();
        return Programs.stream()
                .map(ProgramMapper::mapToProgramDto)
                .collect(Collectors.toList());
	}

	@Override
	public ProgramDto getProgramById(Long id) {
		Program program = programRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Program does not exist with id: " + id));
        return ProgramMapper.mapToProgramDto(program);
	}
	
	@Override
	public ProgramDto createProgram(ProgramDto dto) {
		validate(dto);
		Program Program = ProgramMapper.mapToProgram(dto);
		Program savedProgram = programRepository.save(Program);
		return ProgramMapper.mapToProgramDto(savedProgram);
	}

	@Override
	public ProgramDto updateProgram(Long id, ProgramDto updatedProgramDto) {
//		write validation logic to check if program to be udpated already exist or any other business logic here
		validate(updatedProgramDto);
		ProgramDto oldProgramDto = getProgramById(id);
		if(isProgramInUse(oldProgramDto))
			throw new ProgramInUseException("Program can not be updated because it is in use currently:" + id);
		Program updatedProgram = ProgramMapper.copy(oldProgramDto, updatedProgramDto);
		updatedProgram = programRepository.save(updatedProgram);
		return ProgramMapper.mapToProgramDto(updatedProgram);
	}
	
	@Override
	public void deleteProgram(Long id) {
		String responseMesssage = null;
		ProgramDto programDto = getProgramById(id);
		if(isProgramInUse(programDto)) {
			responseMesssage = "Program:{0}, can not be deleted because it is in use currently.";
			responseMesssage = MessageFormat.format(responseMesssage, programDto.programCode());
			log.info(responseMesssage);
			throw new ProgramInUseException(responseMesssage);
		}else {
			programRepository.deleteById(id);
			responseMesssage = "Program:{0}, deleted successfully.";
			responseMesssage = MessageFormat.format(responseMesssage, programDto.programCode());
			log.info(responseMesssage);
		}
		
	}
	
	@Override
	public ProgramDto findProgramByCode(String code) {
		Program program = programRepository.findProgramByProgramCode(code).orElseThrow(() -> new ResourceNotFoundException("Program does not exist with name: " + code));
		return ProgramMapper.mapToProgramDto(program);
	}

	private boolean isProgramInUse(ProgramDto programDto) {
		boolean isActive = false;
		if(programDto.active()) {
			isActive = true;
		}
		return isActive;
	}
	
	private void validate(ProgramDto dto) {
	}
	
	

}
