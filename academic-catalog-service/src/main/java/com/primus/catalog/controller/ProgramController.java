package com.primus.catalog.controller;

import java.text.MessageFormat;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.primus.catalog.dto.CreateProgramRequest;
import com.primus.catalog.dto.UpdateProgramRequest;
import com.primus.catalog.entity.Program;
import com.primus.catalog.service.ProgramService;

import jakarta.validation.Valid;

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
	public ResponseEntity<List<Program>> getAllPrograms() {
	    List<Program> programs = programService.getAllPrograms();
	    return ResponseEntity.ok(programs);
	}
	
    @GetMapping("/{id}")
    public ResponseEntity<Program> getProgramById(@PathVariable("id") Long id) {
    	Program program = programService.getProgramById(id);
        return ResponseEntity.ok(program);
    }
    
    @PostMapping
	public ResponseEntity<Program> createProgram(@Valid @RequestBody CreateProgramRequest req){
		log.debug("Request data :["+req+"]");
		Program savedProgram = programService.createProgram(req);
		return new ResponseEntity<Program>(savedProgram, HttpStatus.CREATED);
	}
    
    @PutMapping("/{id}")
	public ResponseEntity<Program> updateProgram(@PathVariable Long id,@Valid @RequestBody UpdateProgramRequest req) {
    	Program program = programService.updateProgram(id, req);
        return ResponseEntity.ok(program);
	}
    
    @PatchMapping("/{id}/activate")
    public ResponseEntity<Program> activateProgram(@PathVariable Long id) {
        return ResponseEntity.ok(programService.activateProgram(id));
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteProgram(@PathVariable("id") Long id) {
    	programService.deleteProgram(id);
    	String responseMesssage = "Program:{0}, deleted successfully.";
		responseMesssage = MessageFormat.format(responseMesssage, id);
        return ResponseEntity.ok(responseMesssage);
    }
    
	@GetMapping("/search")
	public ResponseEntity<Program> findProgramByCode(@RequestParam("programCode") String code) {
		Program programDto = programService.findProgramByCode(code);
		return ResponseEntity.ok(programDto);
	}


}
