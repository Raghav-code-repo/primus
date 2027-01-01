
package com.primus.content.controller.questionbank;

import java.util.List;

import com.primus.content.entity.questionbank.QuestionTag;
import com.primus.content.service.questionbank.QuestionTagService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/question-tags")
public class QuestionTagController {

    private final QuestionTagService questionTagService;

    public QuestionTagController(QuestionTagService questionTagService) {
        this.questionTagService = questionTagService;
    }

    @PostMapping
    @PreAuthorize("hasAuthority('QUESTION_CREATE')")
    public ResponseEntity<QuestionTag> createTag(
            @RequestBody QuestionTag tag) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(questionTagService.createTag(tag));
    }

    @GetMapping("/{tagId}")
    @PreAuthorize("hasAuthority('QUESTION_READ')")
    public ResponseEntity<QuestionTag> getTag(
            @PathVariable Long tagId) {

        return ResponseEntity.ok(
                questionTagService.getTag(tagId));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('QUESTION_READ')")
    public ResponseEntity<List<QuestionTag>> getAllTags() {

        return ResponseEntity.ok(
                questionTagService.getAllTags());
    }

    @PutMapping("/{tagId}")
    @PreAuthorize("hasAuthority('QUESTION_UPDATE')")
    public ResponseEntity<QuestionTag> updateTag(
            @PathVariable Long tagId,
            @RequestBody QuestionTag tag) {

        return ResponseEntity.ok(
                questionTagService.updateTag(tagId, tag));
    }

    @DeleteMapping("/{tagId}")
    @PreAuthorize("hasAuthority('QUESTION_DELETE')")
    public ResponseEntity<Void> deleteTag(
            @PathVariable Long tagId) {

        questionTagService.deleteTag(tagId);

        return ResponseEntity.noContent().build();
    }
}
