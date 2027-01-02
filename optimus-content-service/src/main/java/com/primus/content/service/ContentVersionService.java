package com.primus.content.service;

import java.util.List;
import java.util.UUID;

import org.springframework.web.multipart.MultipartFile;

import com.primus.content.dto.Actor;
import com.primus.content.dto.DecisionInputRequest;
import com.primus.content.dto.EditVersionRequest;
import com.primus.content.dto.FeedbackInputRequest;
import com.primus.content.dto.FeedbackViewResponse;
import com.primus.content.dto.MappingInputRequest;
import com.primus.content.dto.NewVersionRequest;
import com.primus.content.dto.ResolveInputRequest;
import com.primus.content.dto.VersionViewResponse;
import com.primus.content.dto.WorkflowViewResponse;

import jakarta.validation.Valid;

public interface ContentVersionService {

	VersionViewResponse newVersion(UUID cid, NewVersionRequest req);
	VersionViewResponse getVersion(UUID id);
	VersionViewResponse editVersion(UUID id, EditVersionRequest req);
	VersionViewResponse uploadFile(UUID id, MultipartFile file);
	VersionViewResponse mapContentsToCurriculumSubtopic(UUID id, MappingInputRequest req);
	VersionViewResponse submitVersionToReview(UUID id, Actor req);
	FeedbackViewResponse addReviewFeedback(UUID id, FeedbackInputRequest req);
	List<FeedbackViewResponse> feedbackList(UUID id);
	FeedbackViewResponse resolve(UUID feedbackId, @Valid ResolveInputRequest req);
	VersionViewResponse decide(UUID id, @Valid DecisionInputRequest req);
	VersionViewResponse returnDraft(UUID id, @Valid Actor user);
	VersionViewResponse publish(UUID id, @Valid Actor user);
	List<WorkflowViewResponse> history(UUID id);
	boolean existsByIdAndContent_IdAndStatus(UUID contentId, UUID versionId);
}
