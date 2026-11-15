package com.primus.catalog.controller;

import java.text.MessageFormat;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.primus.catalog.dto.ProgramDto;
import com.primus.catalog.service.ProgramService;

@RestController
@RequestMapping("/api/v1/programs")
public class ProgramController {
	
    private static final Logger log = LoggerFactory.getLogger(ProgramController.class);
	private ProgramService programService;
	
	
	public ProgramController(ProgramService programService) {
		super();
		this.programService = programService;
	}

	@GetMapping
	public ResponseEntity<List<ProgramDto>> getAllPrograms() {
	    List<ProgramDto> programs = programService.getAllPrograms();
	    return ResponseEntity.ok(programs);
	}
	
    @GetMapping("/{id}")
    public ResponseEntity<ProgramDto> getProgramById(@PathVariable("id") Long id) {
    	ProgramDto programDto = programService.getProgramById(id);
        return ResponseEntity.ok(programDto);
    }
    
    @PostMapping
	public ResponseEntity<ProgramDto> createProgram(@RequestBody ProgramDto dto){
		log.debug("Request data :["+dto+"]");
		ProgramDto savedProgram = programService.createProgram(dto);
		return new ResponseEntity<ProgramDto>(savedProgram, HttpStatus.CREATED);
	}
    
    @PutMapping("/{id}")
	public ResponseEntity<ProgramDto> updateProgram(@PathVariable Long id, @RequestBody ProgramDto dto) {
    	ProgramDto programDto = programService.updateProgram(id, dto);
        return ResponseEntity.ok(programDto);
	}
    
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteProgram(@PathVariable("id") Long id) {
    	programService.deleteProgram(id);
    	String responseMesssage = "Program:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<ProgramDto> findProgramByCode(@RequestParam("programCode") String code) {
		ProgramDto programDto = programService.findProgramByCode(code);
		return ResponseEntity.ok(programDto);
	}


}
