
package com.primus.content.controller.questionbank;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.primus.content.dto.questionbank.request.AssignQuestionReviewerRequest;
import com.primus.content.dto.questionbank.request.QuestionWorkflowActionRequest;
import com.primus.content.dto.questionbank.response.QuestionVersionWorkflowHistoryResponse;
import com.primus.content.entity.questionbank.QuestionVersionReviewHistory;
import com.primus.content.security.UserPrincipal;
import com.primus.content.service.questionbank.QuestionVersionLifecycleService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/question-versions")
public class QuestionVersionLifecycleController {

    private final QuestionVersionLifecycleService lifecycleService;

    public QuestionVersionLifecycleController(
            QuestionVersionLifecycleService lifecycleService) {
        this.lifecycleService = lifecycleService;
    }

    @PostMapping("/{questionVersionId}/submit")
    @PreAuthorize("hasAuthority('QUESTION_SUBMIT')")
    public ResponseEntity<Void> submit(
            @PathVariable Long questionVersionId,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.submitVersion(
                questionVersionId, principal.getUserId());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionVersionId}/assign-reviewer")
    @PreAuthorize("hasAuthority('QUESTION_REVIEW')")
    public ResponseEntity<Void> assignReviewer(
            @PathVariable Long questionVersionId,
            @Valid @RequestBody AssignQuestionReviewerRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.assignReviewer(
                questionVersionId,
                request.reviewerUserId(),
                principal.getUserId());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionVersionId}/start-review")
    @PreAuthorize("hasAuthority('QUESTION_REVIEW')")
    public ResponseEntity<Void> startReview(
            @PathVariable Long questionVersionId,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.startReview(
                questionVersionId, principal.getUserId());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionVersionId}/approve")
    @PreAuthorize("hasAuthority('QUESTION_APPROVE')")
    public ResponseEntity<Void> approve(
            @PathVariable Long questionVersionId,
            @RequestBody(required = false)
            QuestionWorkflowActionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.approveVersion(
                questionVersionId,
                request == null ? null : request.comments(),
                principal.getUserId());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionVersionId}/reject")
    @PreAuthorize("hasAuthority('QUESTION_REJECT')")
    public ResponseEntity<Void> reject(
            @PathVariable Long questionVersionId,
            @Valid @RequestBody QuestionWorkflowActionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.rejectVersion(
                questionVersionId,
                request.comments(),
                principal.getUserId());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionVersionId}/request-revision")
    @PreAuthorize("hasAuthority('QUESTION_UPDATE')")
    public ResponseEntity<Void> requestRevision(
            @PathVariable Long questionVersionId,
            @Valid @RequestBody QuestionWorkflowActionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.requestRevision(
                questionVersionId,
                request.comments(),
                principal.getUserId());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionVersionId}/publish")
    @PreAuthorize("hasAuthority('QUESTION_PUBLISH')")
    public ResponseEntity<Void> publish(
            @PathVariable Long questionVersionId,
            @RequestBody(required = false)
            QuestionWorkflowActionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.publishVersion(
                questionVersionId,
                request == null ? null : request.comments(),
                principal.getUserId());

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{questionVersionId}/workflow")
    @PreAuthorize("hasAnyAuthority('QUESTION_READ', 'QUESTION_REVIEW')")
    public ResponseEntity<List<QuestionVersionWorkflowHistoryResponse>> getWorkflow(
            @PathVariable Long questionVersionId,
            @AuthenticationPrincipal UserPrincipal principal,
            Authentication authentication) {

        boolean broadAccess = hasBroadQuestionAccess(authentication);

        List<QuestionVersionWorkflowHistoryResponse> history =
                lifecycleService.getWorkflowHistoryForActor(
                                questionVersionId,
                                principal.getUserId(),
                                broadAccess)
                        .stream()
                        .map(this::toResponse)
                        .toList();

        return ResponseEntity.ok(history);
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

    private QuestionVersionWorkflowHistoryResponse toResponse(
            QuestionVersionReviewHistory history) {

        return new QuestionVersionWorkflowHistoryResponse(
                history.getVersionReviewHistoryId(),
                history.getQuestionVersion().getQuestionVersionId(),
                history.getPreviousStatus(),
                history.getNewStatus(),
                history.getAction(),
                history.getPerformedByUserId(),
                history.getAssignedReviewerUserId(),
                history.getComments(),
                history.getCreatedAt()
        );
    }
}
