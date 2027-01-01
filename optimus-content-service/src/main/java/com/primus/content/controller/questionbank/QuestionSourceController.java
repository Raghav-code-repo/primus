
package com.primus.content.controller.questionbank;

import com.primus.content.dto.questionbank.request.CreateQuestionSourceRequest;
import com.primus.content.dto.questionbank.response.QuestionSourceResponse;
import com.primus.content.service.questionbank.QuestionSourceService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/questions/{questionId}/sources")
public class QuestionSourceController {

    private final QuestionSourceService questionSourceService;

    public QuestionSourceController(
            QuestionSourceService questionSourceService) {
        this.questionSourceService = questionSourceService;
    }

    @PostMapping
    @PreAuthorize("hasAuthority('QUESTION_UPDATE')")
    public ResponseEntity<QuestionSourceResponse> createSource(
            @PathVariable Long questionId,
            @Valid @RequestBody CreateQuestionSourceRequest request) {

        QuestionSourceResponse response =
                questionSourceService.createSource(questionId, request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('QUESTION_READ')")
    public ResponseEntity<List<QuestionSourceResponse>> getSources(
            @PathVariable Long questionId) {

        return ResponseEntity.ok(
                questionSourceService.getSources(questionId));
    }

    @DeleteMapping("/{sourceId}")
    @PreAuthorize("hasAuthority('QUESTION_UPDATE')")
    public ResponseEntity<Void> deleteSource(
            @PathVariable Long questionId,
            @PathVariable Long sourceId) {

        questionSourceService.deleteSource(questionId, sourceId);

        return ResponseEntity.noContent().build();
    }
}
