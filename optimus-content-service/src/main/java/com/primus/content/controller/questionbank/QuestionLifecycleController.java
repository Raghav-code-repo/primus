
package com.primus.content.controller.questionbank;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.primus.content.dto.questionbank.request.AssignQuestionReviewerRequest;
import com.primus.content.dto.questionbank.request.QuestionWorkflowActionRequest;
import com.primus.content.dto.questionbank.response.QuestionWorkflowHistoryResponse;
import com.primus.content.security.UserPrincipal;
import com.primus.content.service.questionbank.QuestionLifecycleService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/questions")
public class QuestionLifecycleController {

    private final QuestionLifecycleService lifecycleService;

    public QuestionLifecycleController(
            QuestionLifecycleService lifecycleService) {
        this.lifecycleService = lifecycleService;
    }

    @PostMapping("/{questionId}/submit")
    @PreAuthorize("hasAuthority('QUESTION_SUBMIT')")
    public ResponseEntity<Void> submit(
            @PathVariable Long questionId,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.submitQuestion(
                questionId, principal.getUserId());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionId}/assign-reviewer")
    @PreAuthorize("hasAuthority('QUESTION_REVIEW')")
    public ResponseEntity<Void> assignReviewer(
            @PathVariable Long questionId,
            @Valid @RequestBody AssignQuestionReviewerRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.assignReviewer(
                questionId,
                request.reviewerUserId(),
                principal.getUserId());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionId}/start-review")
    @PreAuthorize("hasAuthority('QUESTION_REVIEW')")
    public ResponseEntity<Void> startReview(
            @PathVariable Long questionId,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.startReview(
                questionId, principal.getUserId());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionId}/approve")
    @PreAuthorize("hasAuthority('QUESTION_APPROVE')")
    public ResponseEntity<Void> approve(
            @PathVariable Long questionId,
            @RequestBody(required = false)
            QuestionWorkflowActionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.approveQuestion(
                questionId,
                principal.getUserId(),
                request == null ? null : request.comments());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionId}/reject")
    @PreAuthorize("hasAuthority('QUESTION_REJECT')")
    public ResponseEntity<Void> reject(
            @PathVariable Long questionId,
            @Valid @RequestBody QuestionWorkflowActionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.rejectQuestion(
                questionId,
                principal.getUserId(),
                request.comments());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionId}/request-revision")
    @PreAuthorize("hasAuthority('QUESTION_UPDATE')")
    public ResponseEntity<Void> requestRevision(
            @PathVariable Long questionId,
            @Valid @RequestBody QuestionWorkflowActionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.requestRevision(
                questionId,
                principal.getUserId(),
                request.comments());

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{questionId}/publish")
    @PreAuthorize("hasAuthority('QUESTION_PUBLISH')")
    public ResponseEntity<Void> publish(
            @PathVariable Long questionId,
            @RequestBody(required = false)
            QuestionWorkflowActionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        lifecycleService.publishQuestion(
                questionId,
                principal.getUserId(),
                request == null ? null : request.comments());

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{questionId}/workflow")
    @PreAuthorize("hasAuthority('QUESTION_READ')")
    public ResponseEntity<List<QuestionWorkflowHistoryResponse>> getWorkflow(
            @PathVariable Long questionId) {

        return ResponseEntity.ok(
                lifecycleService.getWorkflowHistory(questionId));
    }
}
