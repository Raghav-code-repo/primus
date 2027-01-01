
package com.primus.content.controller.questionbank;

import java.util.List;

import com.primus.content.dto.questionbank.request.CreateQuestionVersionRequest;
import com.primus.content.dto.questionbank.request.UpdateQuestionVersionRequest;
import com.primus.content.dto.questionbank.response.QuestionVersionResponse;
import com.primus.content.security.UserPrincipal;
import com.primus.content.service.questionbank.QuestionVersionService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class QuestionVersionController {

    private final QuestionVersionService questionVersionService;

    public QuestionVersionController(
            QuestionVersionService questionVersionService) {
        this.questionVersionService = questionVersionService;
    }

    /**
     * Create a new version for an existing question.
     *
     * POST /api/v1/questions/{questionId}/versions
     */
    @PostMapping("/questions/{questionId}/versions")
    @PreAuthorize("hasAuthority('QUESTION_CREATE')")
    public ResponseEntity<QuestionVersionResponse> createVersion(
            @PathVariable Long questionId,
            @Valid @RequestBody CreateQuestionVersionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        QuestionVersionResponse response =
                questionVersionService.createVersion(
                        questionId,
                        request,
                        principal.getUserId());

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    /**
     * Get all versions belonging to a question.
     *
     * GET /api/v1/questions/{questionId}/versions
     */
    @GetMapping("/questions/{questionId}/versions")
    @PreAuthorize("hasAuthority('QUESTION_READ')")
    public ResponseEntity<List<QuestionVersionResponse>> getVersionsByQuestionId(
            @PathVariable Long questionId) {

        List<QuestionVersionResponse> response =
                questionVersionService.getVersionsByQuestionId(questionId);

        return ResponseEntity.ok(response);
    }

    /**
     * Get a specific question version.
     *
     * GET /api/v1/question-versions/{questionVersionId}
     */
    @GetMapping("/question-versions/{questionVersionId}")
    @PreAuthorize("hasAnyAuthority('QUESTION_READ', 'QUESTION_REVIEW')")
    public ResponseEntity<QuestionVersionResponse> getVersion(
            @PathVariable Long questionVersionId,
            @AuthenticationPrincipal UserPrincipal principal,
            Authentication authentication) {

        boolean broadAccess = hasBroadQuestionAccess(authentication);

        return ResponseEntity.ok(
                questionVersionService.getVersionForActor(
                        questionVersionId,
                        principal.getUserId(),
                        broadAccess));
    }

    private boolean hasBroadQuestionAccess(Authentication authentication) {
        if (authentication == null) {
            return false;
        }
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(authority -> authority.equals("ROLE_ADMIN")
                        || authority.equals("ROLE_ADMINISTRATOR")
                        || authority.equals("QUESTION_UPDATE")
                        || authority.equals("QUESTION_APPROVE")
                        || authority.equals("QUESTION_REJECT")
                        || authority.equals("QUESTION_PUBLISH"));
    }

    /**
     * Update an existing DRAFT question version.
     *
     * PUT /api/v1/question-versions/{questionVersionId}
     */
    @PutMapping("/question-versions/{questionVersionId}")
    @PreAuthorize("hasAuthority('QUESTION_UPDATE')")
    public ResponseEntity<QuestionVersionResponse> updateVersion(
            @PathVariable Long questionVersionId,
            @Valid @RequestBody UpdateQuestionVersionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        QuestionVersionResponse response =
                questionVersionService.updateVersion(
                        questionVersionId,
                        request,
                        principal.getUserId());

        return ResponseEntity.ok(response);
    }
}
