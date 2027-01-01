
package com.primus.content.controller.questionbank;

import com.primus.content.dto.questionbank.request.CreateQuestionRequest;
import com.primus.content.dto.questionbank.response.QuestionDetailResponse;
import com.primus.content.dto.questionbank.response.QuestionMyReviewPageResponse;
import com.primus.content.dto.questionbank.response.QuestionPageResponse;
import com.primus.content.dto.questionbank.response.QuestionResponse;
import com.primus.content.service.questionbank.QuestionService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import com.primus.content.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

@RestController
@RequestMapping("/api/v1/questions")
public class QuestionController {

    private final QuestionService questionService;

    public QuestionController(QuestionService questionService) {
        this.questionService = questionService;
    }

    // =====================================================
    // CREATE QUESTION
    // POST /api/v1/questions
    // Required: QUESTION_CREATE
    // =====================================================
    @PostMapping
    @PreAuthorize("hasAuthority('QUESTION_CREATE')")
    public ResponseEntity<QuestionResponse> createQuestion(
            @Valid @RequestBody CreateQuestionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {

        if (principal == null) {
            throw new IllegalStateException(
                    "Authenticated user principal is missing");
        }

        QuestionResponse response =
                questionService.createQuestion(
                        request,
                        principal.getUserId()
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // =====================================================
    // LIST QUESTIONS
    // GET /api/v1/questions
    // Required: QUESTION_READ
    // =====================================================
    @GetMapping
    @PreAuthorize("hasAuthority('QUESTION_READ')")
    public ResponseEntity<QuestionPageResponse> listQuestions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String questionType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String difficulty,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        QuestionPageResponse response =
                questionService.listQuestions(
                        page,
                        size,
                        search,
                        questionType,
                        status,
                        difficulty,
                        sortBy,
                        sortDir
                );

        return ResponseEntity.ok(response);
    }

    // =====================================================
    // GET QUESTION BY ID
    // GET /api/v1/questions/{questionId}
    // Required: QUESTION_READ
    // =====================================================
    @GetMapping("/{questionId}")
    @PreAuthorize("hasAuthority('QUESTION_READ')")
    public ResponseEntity<QuestionResponse> getQuestion(
            @PathVariable Long questionId) {

        return ResponseEntity.ok(
                questionService.getQuestion(questionId)
        );
    }

    // =====================================================
    // DELETE / ARCHIVE QUESTION
    // DELETE /api/v1/questions/{questionId}
    // Required: QUESTION_DELETE
    // =====================================================
    @DeleteMapping("/{questionId}")
    @PreAuthorize("hasAuthority('QUESTION_DELETE')")
    public ResponseEntity<Void> deleteQuestion(
            @PathVariable Long questionId) {

        questionService.deleteQuestion(questionId);

        return ResponseEntity.noContent().build();
    }

    // =====================================================
    // GET QUESTION DETAILS
    // GET /api/v1/questions/{questionId}/details
    // Required: QUESTION_READ
    // =====================================================
    @GetMapping("/{questionId}/details")
    @PreAuthorize("hasAuthority('QUESTION_READ')")
    public ResponseEntity<QuestionDetailResponse> getQuestionDetails(
            @PathVariable Long questionId) {

        return ResponseEntity.ok(
                questionService.getQuestionDetails(questionId)
        );
    }

    // =====================================================
// LIST MY REVIEWS
    // GET /api/v1/questions/my-reviews
    // Required: QUESTION_READ or QUESTION_REVIEW
    @GetMapping("/my-reviews")
    @PreAuthorize("hasAnyAuthority('QUESTION_READ', 'QUESTION_REVIEW')")
    public ResponseEntity<QuestionMyReviewPageResponse> listMyReviews(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String questionType,
            @RequestParam(required = false) String difficulty,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        if (principal == null) {
            throw new IllegalStateException(
                    "Authenticated user principal is missing");
        }

        QuestionMyReviewPageResponse response =
                questionService.listMyReviews(
                        principal.getUserId(),
                        page,
                        size,
                        search,
                        questionType,
                        difficulty,
                        sortBy,
                        sortDir
                );

        return ResponseEntity.ok(response);
    }
}
