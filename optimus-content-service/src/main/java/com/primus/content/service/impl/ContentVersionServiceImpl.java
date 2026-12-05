package com.primus.content.service.impl;

import java.net.URI;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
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
import com.primus.content.entity.Content;
import com.primus.content.entity.ContentType;
import com.primus.content.entity.ContentVersion;
import com.primus.content.entity.ContentVersionCurriculumSubtopicMapping;
import com.primus.content.entity.ContentWorkflowEvent;
import com.primus.content.entity.Decision;
import com.primus.content.entity.Feedback;
import com.primus.content.entity.FeedbackSeverity;
import com.primus.content.entity.FeedbackStatus;
import com.primus.content.entity.VersionStatus;
import com.primus.content.exception.ContentException;
import com.primus.content.helper.ContentHelper;
import com.primus.content.intergration.AcademicCatalogClient;
import com.primus.content.repository.ContentRepository;
import com.primus.content.repository.ContentVersionCurriculumSubtopicMappingRepository;
import com.primus.content.repository.ContentWorkflowRepository;
import com.primus.content.repository.FeedbackRepository;
import com.primus.content.repository.VersionRepository;
import com.primus.content.service.ContentVersionService;
import com.primus.content.service.FileStorageService;

import jakarta.validation.Valid;


@Service
public class ContentVersionServiceImpl implements ContentVersionService {

	private static final Logger log = LoggerFactory.getLogger(ContentVersionServiceImpl.class);
	private final ContentRepository cRepo;
	private final VersionRepository vRepo;
	private final ContentVersionCurriculumSubtopicMappingRepository mappingRepo;
	private final ContentWorkflowRepository cWorkflowRepo;
	private final FeedbackRepository feedbackRepo;
	private final FileStorageService storage;
	private final AcademicCatalogClient catalogClient;
	
	public ContentVersionServiceImpl(ContentRepository cRepo, VersionRepository vRepo, ContentVersionCurriculumSubtopicMappingRepository mappingRepo,
			ContentWorkflowRepository cWorkflowRepo, FeedbackRepository feedbackRepo, FileStorageService storage, AcademicCatalogClient cClient) {
		super();
		this.cRepo = cRepo;
		this.vRepo = vRepo;
		this.mappingRepo = mappingRepo;
		this.cWorkflowRepo = cWorkflowRepo;
		this.feedbackRepo = feedbackRepo;
		this.storage = storage;
		this.catalogClient = cClient;
	}
	
	@Override
	public VersionViewResponse newVersion(UUID contentId, NewVersionRequest newVersionReq) {
		Content content = content(contentId);
		log.info("Show me content type:"+content.getContentType());
		int versionNo = vRepo.findTopByContent_IdOrderByVersionNumberDesc(contentId).map(contentVersion -> contentVersion.getVersionNumber() + 1).orElse(1);
		
		ContentVersion contentVersion = ContentHelper.mapToContentVersion(content, versionNo, newVersionReq);
		return convertToVersionViewResponse(vRepo.save(contentVersion));
	}
	
	@Override
	public VersionViewResponse getVersion(UUID id) {
		return convertToVersionViewResponse(version(id));
	}
	
	@Override
	public VersionViewResponse editVersion(UUID id, EditVersionRequest req) {
		ContentVersion cVersion = version(id);
		editable(cVersion);
		if (req.contentType() == ContentType.EXTERNAL_LINK)
			url(req.externalUrl());
		cVersion.setTitle(req.title().trim());
		cVersion.setDescription(req.description());
		cVersion.setContentType(req.contentType());
		cVersion.setExternalUrl(req.externalUrl());
		cVersion.setChangeSummary(req.changeSummary());
		return convertToVersionViewResponse(vRepo.save(cVersion));
	}
	
	@Override
	public VersionViewResponse uploadFile(UUID id, MultipartFile file) {
		ContentVersion cVersion = version(id);
		editable(cVersion);
		String key = storage.save(file);
		cVersion.setStorageKey(key);
		String name = Optional.ofNullable(file.getOriginalFilename()).orElse("upload").replaceAll("[\\\\/\\r\\n]", "_");
		cVersion.setOriginalFileName(name.length() > 255 ? name.substring(name.length() - 255) : name);
		cVersion.setMimeType(file.getContentType());
		cVersion.setFileSizeBytes(file.getSize());
		return convertToVersionViewResponse(vRepo.save(cVersion));
	}
	
	@Override
	@Transactional
	public VersionViewResponse mapContentsToCurriculumSubtopic(UUID id, MappingInputRequest req) {
		ContentVersion cVersion = version(id);
		log.info("Show be status:"+cVersion.getStatus());
		editable(cVersion);
		if (req.curriculumSubtopicIds().size() != new HashSet<>(req.curriculumSubtopicIds()).size())
			throw ContentException.bad("Duplicate subtopic mapping IDs");
		req.curriculumSubtopicIds().forEach(catalogClient::validate);
		mappingRepo.deleteByVersion_Id(id);
		req.curriculumSubtopicIds().forEach(subtopic -> mappingRepo.save(new ContentVersionCurriculumSubtopicMapping(cVersion, subtopic)));
		return convertToVersionViewResponse(cVersion);
	}
	
	@Override
	public VersionViewResponse submitVersionToReview(UUID id, Actor req) {
		ContentVersion cVersion = version(id);
		editable(cVersion);
		if (cVersion.getContentType() == ContentType.EXTERNAL_LINK)
			url(cVersion.getExternalUrl());
		else if (cVersion.getStorageKey() == null)
			throw ContentException.bad("Upload a resource before submitting");
		if (mappingRepo.findByVersion_Id(id).isEmpty())
			throw ContentException.bad("Map at least one curriculum subtopic prior to submit for review.");
		cotentWorkflowTransition(cVersion, VersionStatus.IN_REVIEW, "SUBMIT_REVIEW", req.actorUserId(), null);
		return convertToVersionViewResponse(cVersion);
	}
	
	@Override
	public FeedbackViewResponse addReviewFeedback(UUID id, FeedbackInputRequest req) {
		ContentVersion cVersion = version(id);
		if (cVersion.getStatus() != VersionStatus.IN_REVIEW)
			throw ContentException.conflict("Feedback is allowed only during review");
		if (cVersion.getPageCount() != null && req.pageNumber() > cVersion.getPageCount())
			throw ContentException.bad("Page exceeds document page count");
		
		Feedback fb = convertToCreateNewFeedback(cVersion, req.pageNumber(), req.anchorText(), req.comment(), req.severity(), req.createdBy());
		Feedback savedFeedback = feedbackRepo.save(fb);
		return convertTofeedbackViewResponse(savedFeedback);
	}
	
	@Override
	@Transactional(readOnly = true)
	public List<FeedbackViewResponse> feedbackList(UUID id) {
			version(id);
			return feedbackRepo.findByVersion_IdOrderByPageNumberAscCreatedAtAsc(id).stream().map(this::convertTofeedbackViewResponse).toList();
	}
	
	@Override
	public FeedbackViewResponse resolve(UUID feedbackId, ResolveInputRequest req) {
		Feedback fb = feedbackRepo.findById(feedbackId).orElseThrow(() -> ContentException.missing("Feedback not found"));
		if (fb.getStatus() == FeedbackStatus.RESOLVED)
			throw ContentException.conflict("Feedback already resolved");
		fb.setStatus(FeedbackStatus.RESOLVED);
		fb.setResolvedBy(req.resolvedBy());
		fb.setResolvedAt(Instant.now());
		fb.setResolutionNote(req.resolutionNote());
		return convertTofeedbackViewResponse(feedbackRepo.save(fb));
	}
	
	@Override
	public VersionViewResponse decide(UUID id, @Valid DecisionInputRequest req) {
		ContentVersion cVersion = version(id);
		if (cVersion.getStatus() != VersionStatus.IN_REVIEW)
			throw ContentException.conflict("Version is not under review and not in state to Approve/Request_changes/Reject");
		if (req.decision() == Decision.APPROVE) {
			if (feedbackRepo.countByVersion_IdAndStatus(id, FeedbackStatus.OPEN) > 0)
				throw ContentException.conflict("Resolve all page feedback before approval");
			cVersion.setApprovedAt(Instant.now());
			cotentWorkflowTransition(cVersion, VersionStatus.APPROVED, "APPROVE", req.actorUserId(), req.note());
		} else if (req.decision() == Decision.REQUEST_CHANGES)
			cotentWorkflowTransition(cVersion, VersionStatus.CHANGES_REQUESTED, "REQUEST_CHANGES", req.actorUserId(), req.note());
		else
			cotentWorkflowTransition(cVersion, VersionStatus.REJECTED, "REJECT", req.actorUserId(), req.note());
		return convertToVersionViewResponse(cVersion);
	}
	
	@Override
	public VersionViewResponse returnDraft(UUID id, @Valid Actor user) {
		ContentVersion cVersion = version(id);
		if (cVersion.getStatus() != VersionStatus.CHANGES_REQUESTED)
			throw ContentException.conflict("Version is not awaiting changes");
		cotentWorkflowTransition(cVersion, VersionStatus.DRAFT, "RETURN_TO_DRAFT", user.actorUserId(), null);
		return convertToVersionViewResponse(cVersion);
	}
	
	@Override
	public VersionViewResponse publish(UUID id, @Valid Actor user) {
		ContentVersion cVersion = version(id);
		if (cVersion.getStatus() != VersionStatus.APPROVED)
			throw ContentException.conflict("Only approved versions can be published");
		cVersion.setPublishedAt(Instant.now());
		cotentWorkflowTransition(cVersion, VersionStatus.PUBLISHED, "PUBLISH", user.actorUserId(), null);
		return convertToVersionViewResponse(cVersion);
	}

	@Override
	public List<WorkflowViewResponse> history(UUID id) {
		version(id);
		return cWorkflowRepo.findByVersionIdOrderByCreatedAtAsc(id).stream()
				.map(wFlowEvent -> new WorkflowViewResponse(wFlowEvent.getFromStatus(), wFlowEvent.getToStatus(),
						wFlowEvent.getAction(), wFlowEvent.getActor(), wFlowEvent.getNote(), wFlowEvent.getCreatedAt()))
				.toList();
	}

	private Feedback convertToCreateNewFeedback(ContentVersion contentVer, int pageNum, String anText, String comment,
			FeedbackSeverity severity, String by) {
		Feedback fb = new Feedback();
		fb.setVersion(contentVer);
		fb.setPageNumber(pageNum);
		fb.setAnchorText(anText);
		fb.setComment(comment);
		fb.setSeverity(severity);
		fb.setStatus(FeedbackStatus.OPEN);
		fb.setCreatedBy(by);
		fb.setCreatedAt(Instant.now());
		return fb;
	}
	
	private void cotentWorkflowTransition(ContentVersion contentVer, VersionStatus to, String action, String actor, String note) {
		VersionStatus from = contentVer.getStatus();
		boolean ok = (from == VersionStatus.DRAFT && to == VersionStatus.IN_REVIEW) 
							|| 
					(from == VersionStatus.IN_REVIEW && Set.of(VersionStatus.APPROVED, VersionStatus.CHANGES_REQUESTED, VersionStatus.REJECTED).contains(to))
							|| 
					(from == VersionStatus.CHANGES_REQUESTED && to == VersionStatus.DRAFT)
							|| 
					(from == VersionStatus.APPROVED && to == VersionStatus.PUBLISHED);
		if (!ok)
			throw ContentException.conflict("Invalid content workflow transition " + from + " -> " + to);
		contentVer.setStatus(to);
		contentVer.setSubmittedAt(Instant.now());
		vRepo.save(contentVer);
		cWorkflowRepo.save(convertToContentWorkflow(contentVer.getId(), from.name(), to.name(), action, actor, note));
	}
	
	private ContentWorkflowEvent convertToContentWorkflow(UUID vId, String fromStatus, String toStatus, String action,
			String by, String note) {

		ContentWorkflowEvent cWorkflowEvent = new ContentWorkflowEvent();
		cWorkflowEvent.setVersionId(vId);
		cWorkflowEvent.setFromStatus(fromStatus);
		cWorkflowEvent.setToStatus(toStatus);
		cWorkflowEvent.setAction(action);
		cWorkflowEvent.setActor(by);
		cWorkflowEvent.setNote(note);
		return cWorkflowEvent;
	}

	private void editable(ContentVersion contentVer) {
		if (contentVer.getStatus() != VersionStatus.DRAFT && contentVer.getStatus() != VersionStatus.CHANGES_REQUESTED)
			throw ContentException.conflict("Version is locked in its current state");
	}

	private void url(String s) {
		try {
			URI u = URI.create(Objects.requireNonNull(s));
			if (!Set.of("http", "https").contains(u.getScheme()) || u.getHost() == null)
				throw new Exception();
		} catch (Exception e) {
			throw ContentException.bad("A valid HTTP/HTTPS external URL is required");
		}
	}

	private Content content(UUID id) {
		return cRepo.findById(id).orElseThrow(() -> ContentException.missing("Content not found"));
	}

	private ContentVersion version(UUID id) {
		return vRepo.findById(id).orElseThrow(() -> ContentException.missing("Version not found"));
	}

	private VersionViewResponse convertToVersionViewResponse(ContentVersion contentVer) {
		return new VersionViewResponse(contentVer.getId(), contentVer.getContent().getId(),
				contentVer.getVersionNumber(), contentVer.getTitle(), contentVer.getDescription(),
				contentVer.getStatus(), contentVer.getContentType(), contentVer.getOriginalFileName(),
				contentVer.getMimeType(), contentVer.getFileSizeBytes(), contentVer.getPageCount(),
				contentVer.getExternalUrl(),
				mappingRepo.findByVersion_Id(contentVer.getId()).stream().map(m -> m.getSubtopicId()).toList(),
				contentVer.getCreatedAt(), contentVer.getSubmittedAt(), contentVer.getApprovedAt(),
				contentVer.getPublishedAt());
	}

	private FeedbackViewResponse convertTofeedbackViewResponse(Feedback fb) {

		return new FeedbackViewResponse(fb.getId(), fb.getPageNumber(), fb.getAnchorText(), fb.getComment(),
				fb.getSeverity(), fb.getStatus(), fb.getCreatedBy(), fb.getCreatedAt(), fb.getResolvedBy(),
				fb.getResolvedAt(), fb.getResolutionNote());
	}

}
