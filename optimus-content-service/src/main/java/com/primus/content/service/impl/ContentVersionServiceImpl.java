
package com.primus.content.service.impl;

import java.net.URI;
import java.time.Instant;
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

    private static final Logger log =
            LoggerFactory.getLogger(ContentVersionServiceImpl.class);

    private final ContentRepository cRepo;
    private final VersionRepository vRepo;
    private final ContentVersionCurriculumSubtopicMappingRepository mappingRepo;
    private final ContentWorkflowRepository cWorkflowRepo;
    private final FeedbackRepository feedbackRepo;
    private final FileStorageService storage;
    private final AcademicCatalogClient catalogClient;

    public ContentVersionServiceImpl(
            ContentRepository cRepo,
            VersionRepository vRepo,
            ContentVersionCurriculumSubtopicMappingRepository mappingRepo,
            ContentWorkflowRepository cWorkflowRepo,
            FeedbackRepository feedbackRepo,
            FileStorageService storage,
            AcademicCatalogClient catalogClient) {

        this.cRepo = cRepo;
        this.vRepo = vRepo;
        this.mappingRepo = mappingRepo;
        this.cWorkflowRepo = cWorkflowRepo;
        this.feedbackRepo = feedbackRepo;
        this.storage = storage;
        this.catalogClient = catalogClient;
    }

    // =====================================================
    // CREATE NEW VERSION
    // =====================================================

    @Override
    @Transactional
    public VersionViewResponse newVersion(
            UUID contentId,
            @Valid NewVersionRequest newVersionReq) {

        Content content = content(contentId);

        int versionNo = vRepo
                .findTopByContent_IdOrderByVersionNumberDesc(contentId)
                .map(existing -> existing.getVersionNumber() + 1)
                .orElse(1);

        ContentVersion contentVersion =
                ContentHelper.mapToContentVersion(
                        content, versionNo, newVersionReq);

        ContentVersion savedVersion = vRepo.save(contentVersion);

        log.info("Created content version: contentId={}, versionNo={}",
                contentId, versionNo);

        return convertToVersionViewResponse(savedVersion);
    }

    // =====================================================
    // GET VERSION
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public VersionViewResponse getVersion(UUID id) {

        return convertToVersionViewResponse(version(id));
    }

    // =====================================================
    // EDIT VERSION
    // =====================================================

    @Override
    @Transactional
    public VersionViewResponse editVersion(
            UUID id,
            @Valid EditVersionRequest req) {

        ContentVersion cVersion = version(id);

        editable(cVersion);

        if (req.contentType() == ContentType.EXTERNAL_LINK) {
            url(req.externalUrl());
        }

        cVersion.setTitle(req.title().trim());
        cVersion.setDescription(req.description());
        cVersion.setContentType(req.contentType());
        cVersion.setExternalUrl(req.externalUrl());
        cVersion.setChangeSummary(req.changeSummary());

        return convertToVersionViewResponse(vRepo.save(cVersion));
    }

    // =====================================================
    // UPLOAD FILE
    // =====================================================

    @Override
    @Transactional
    public VersionViewResponse uploadFile(
            UUID id,
            MultipartFile file) {

        ContentVersion cVersion = version(id);

        editable(cVersion);

        if (file == null || file.isEmpty()) {
            throw ContentException.bad("Please select a file to upload");
        }

        String key = storage.save(file);

        cVersion.setStorageKey(key);

        String name = Optional.ofNullable(file.getOriginalFilename())
                .orElse("upload")
                .replaceAll("[\\\\/\\r\\n]", "_");

        cVersion.setOriginalFileName(
                name.length() > 255
                        ? name.substring(name.length() - 255)
                        : name);

        cVersion.setMimeType(file.getContentType());
        cVersion.setFileSizeBytes(file.getSize());

        return convertToVersionViewResponse(vRepo.save(cVersion));
    }

    // =====================================================
    // MAP CONTENT TO CURRICULUM SUBTOPICS
    // =====================================================

    @Override
    @Transactional
    public VersionViewResponse mapContentsToCurriculumSubtopic(
            UUID id,
            @Valid MappingInputRequest req) {

        ContentVersion cVersion = version(id);

        editable(cVersion);

        // MappingInputRequest returns Set<UUID>.
        Set<UUID> subtopicIds = req.curriculumSubtopicIds();

        if (subtopicIds == null || subtopicIds.isEmpty()) {
            throw ContentException.bad(
                    "At least one curriculum subtopic must be selected");
        }

        // Validate every subtopic against Academic Catalog.
        subtopicIds.forEach(catalogClient::validate);

        // Delete existing mappings.
        mappingRepo.deleteByVersion_Id(id);

        // Insert the new mappings.
        subtopicIds.forEach(subtopicId -> {
            ContentVersionCurriculumSubtopicMapping mapping =
                    new ContentVersionCurriculumSubtopicMapping(
                            cVersion, subtopicId);

            mappingRepo.save(mapping);
        });

        log.info("Mapped {} curriculum subtopics to versionId={}",
                subtopicIds.size(), id);

        return convertToVersionViewResponse(cVersion);
    }

    // =====================================================
    // SUBMIT VERSION FOR REVIEW
    // =====================================================

    @Override
    @Transactional
    public VersionViewResponse submitVersionToReview(
            UUID id,
            @Valid Actor req) {

        ContentVersion cVersion = version(id);

        editable(cVersion);

        if (cVersion.getContentType() == ContentType.EXTERNAL_LINK) {

            url(cVersion.getExternalUrl());

        } else if (cVersion.getStorageKey() == null
                || cVersion.getStorageKey().isBlank()) {

            throw ContentException.bad(
                    "Upload a resource before submitting");
        }

        if (mappingRepo.findByVersion_Id(id).isEmpty()) {
            throw ContentException.bad(
                    "Map at least one curriculum subtopic prior to submit for review");
        }

        contentWorkflowTransition(
                cVersion,
                VersionStatus.IN_REVIEW,
                "SUBMIT_REVIEW",
                req.actorUserId(),
                null);

        return convertToVersionViewResponse(cVersion);
    }

    // =====================================================
    // ADD REVIEW FEEDBACK
    // =====================================================

    @Override
    @Transactional
    public FeedbackViewResponse addReviewFeedback(
            UUID id,
            @Valid FeedbackInputRequest req) {

        ContentVersion cVersion = version(id);

        if (cVersion.getStatus() != VersionStatus.IN_REVIEW) {
            throw ContentException.conflict(
                    "Feedback is allowed only during review");
        }

        if (req.pageNumber() <= 0) {
            throw ContentException.bad(
                    "Page number must be greater than zero");
        }

        if (cVersion.getPageCount() != null
                && req.pageNumber() > cVersion.getPageCount()) {

            throw ContentException.bad(
                    "Page exceeds document page count");
        }

        Feedback fb = convertToCreateNewFeedback(
                cVersion,
                req.pageNumber(),
                req.anchorText(),
                req.comment(),
                req.severity(),
                req.createdBy());

        return convertToFeedbackViewResponse(feedbackRepo.save(fb));
    }

    // =====================================================
    // LIST FEEDBACK
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public java.util.List<FeedbackViewResponse> feedbackList(UUID id) {

        version(id);

        return feedbackRepo
                .findByVersion_IdOrderByPageNumberAscCreatedAtAsc(id)
                .stream()
                .map(this::convertToFeedbackViewResponse)
                .toList();
    }

    // =====================================================
    // RESOLVE FEEDBACK
    // =====================================================

    @Override
    @Transactional
    public FeedbackViewResponse resolve(
            UUID feedbackId,
            @Valid ResolveInputRequest req) {

        Feedback fb = feedbackRepo.findById(feedbackId)
                .orElseThrow(() ->
                        ContentException.missing("Feedback not found"));

        if (fb.getStatus() == FeedbackStatus.RESOLVED) {
            throw ContentException.conflict(
                    "Feedback already resolved");
        }

        fb.setStatus(FeedbackStatus.RESOLVED);
        fb.setResolvedBy(req.resolvedBy());
        fb.setResolvedAt(Instant.now());
        fb.setResolutionNote(req.resolutionNote());

        return convertToFeedbackViewResponse(feedbackRepo.save(fb));
    }

    // =====================================================
    // APPROVE / REQUEST CHANGES / REJECT
    // =====================================================

    @Override
    @Transactional
    public VersionViewResponse decide(
            UUID id,
            @Valid DecisionInputRequest req) {

        ContentVersion cVersion = version(id);

        if (cVersion.getStatus() != VersionStatus.IN_REVIEW) {
            throw ContentException.conflict(
                    "Version is not under review and cannot be decided");
        }

        if (req.decision() == Decision.APPROVE) {

            if (feedbackRepo.countByVersion_IdAndStatus(
                    id, FeedbackStatus.OPEN) > 0) {

                throw ContentException.conflict(
                        "Resolve all page feedback before approval");
            }

            cVersion.setApprovedAt(Instant.now());

            contentWorkflowTransition(
                    cVersion,
                    VersionStatus.APPROVED,
                    "APPROVE",
                    req.actorUserId(),
                    req.note());

        } else if (req.decision() == Decision.REQUEST_CHANGES) {

            contentWorkflowTransition(
                    cVersion,
                    VersionStatus.CHANGES_REQUESTED,
                    "REQUEST_CHANGES",
                    req.actorUserId(),
                    req.note());

        } else {

            contentWorkflowTransition(
                    cVersion,
                    VersionStatus.REJECTED,
                    "REJECT",
                    req.actorUserId(),
                    req.note());
        }

        return convertToVersionViewResponse(cVersion);
    }

    // =====================================================
    // RETURN TO DRAFT
    // =====================================================

    @Override
    @Transactional
    public VersionViewResponse returnDraft(
            UUID id,
            @Valid Actor user) {

        ContentVersion cVersion = version(id);

        if (cVersion.getStatus() != VersionStatus.CHANGES_REQUESTED) {
            throw ContentException.conflict(
                    "Version is not awaiting changes");
        }

        contentWorkflowTransition(
                cVersion,
                VersionStatus.DRAFT,
                "RETURN_TO_DRAFT",
                user.actorUserId(),
                null);

        return convertToVersionViewResponse(cVersion);
    }

    // =====================================================
    // PUBLISH
    // =====================================================

    @Override
    @Transactional
    public VersionViewResponse publish(
            UUID id,
            @Valid Actor user) {

        ContentVersion cVersion = version(id);

        if (cVersion.getStatus() != VersionStatus.APPROVED) {
            throw ContentException.conflict(
                    "Only approved versions can be published");
        }

        cVersion.setPublishedAt(Instant.now());

        contentWorkflowTransition(
                cVersion,
                VersionStatus.PUBLISHED,
                "PUBLISH",
                user.actorUserId(),
                null);

        return convertToVersionViewResponse(cVersion);
    }

    // =====================================================
    // WORKFLOW HISTORY
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public java.util.List<WorkflowViewResponse> history(UUID id) {

        version(id);

        return cWorkflowRepo
                .findByVersionIdOrderByCreatedAtAsc(id)
                .stream()
                .map(event -> new WorkflowViewResponse(
                        event.getFromStatus(),
                        event.getToStatus(),
                        event.getAction(),
                        event.getActor(),
                        event.getNote(),
                        event.getCreatedAt()))
                .toList();
    }

    // =====================================================
    // CREATE FEEDBACK ENTITY
    // =====================================================

    private Feedback convertToCreateNewFeedback(
            ContentVersion contentVer,
            int pageNum,
            String anchorText,
            String comment,
            FeedbackSeverity severity,
            String createdBy) {

        Feedback fb = new Feedback();

        fb.setVersion(contentVer);
        fb.setPageNumber(pageNum);
        fb.setAnchorText(anchorText);
        fb.setComment(comment);
        fb.setSeverity(severity);
        fb.setStatus(FeedbackStatus.OPEN);
        fb.setCreatedBy(createdBy);
        fb.setCreatedAt(Instant.now());

        return fb;
    }

    // =====================================================
    // WORKFLOW TRANSITION
    // =====================================================

    private void contentWorkflowTransition(
            ContentVersion contentVer,
            VersionStatus to,
            String action,
            String actor,
            String note) {

        VersionStatus from = contentVer.getStatus();

        boolean validTransition =
                (from == VersionStatus.DRAFT
                        && to == VersionStatus.IN_REVIEW)
                ||
                (from == VersionStatus.IN_REVIEW
                        && Set.of(
                                VersionStatus.APPROVED,
                                VersionStatus.CHANGES_REQUESTED,
                                VersionStatus.REJECTED)
                        .contains(to))
                ||
                (from == VersionStatus.CHANGES_REQUESTED
                        && to == VersionStatus.DRAFT)
                ||
                (from == VersionStatus.APPROVED
                        && to == VersionStatus.PUBLISHED);

        if (!validTransition) {
            throw ContentException.conflict(
                    "Invalid content workflow transition "
                            + from + " -> " + to);
        }

        contentVer.setStatus(to);

        // Only set submittedAt when submitted for review.
        if (from == VersionStatus.DRAFT
                && to == VersionStatus.IN_REVIEW) {

            contentVer.setSubmittedAt(Instant.now());
        }

        vRepo.save(contentVer);

        ContentWorkflowEvent event = convertToContentWorkflow(
                contentVer.getId(),
                from.name(),
                to.name(),
                action,
                actor,
                note);

        cWorkflowRepo.save(event);

        log.info("Workflow transition: versionId={}, from={}, to={}",
                contentVer.getId(), from, to);
    }

    // =====================================================
    // CREATE WORKFLOW EVENT
    // =====================================================

    private ContentWorkflowEvent convertToContentWorkflow(
            UUID versionId,
            String fromStatus,
            String toStatus,
            String action,
            String actor,
            String note) {

        ContentWorkflowEvent event = new ContentWorkflowEvent();

        event.setVersionId(versionId);
        event.setFromStatus(fromStatus);
        event.setToStatus(toStatus);
        event.setAction(action);
        event.setActor(actor);
        event.setNote(note);

        return event;
    }

    // =====================================================
    // CHECK EDITABLE
    // =====================================================

    private void editable(ContentVersion contentVer) {

        if (contentVer.getStatus() != VersionStatus.DRAFT
                && contentVer.getStatus() != VersionStatus.CHANGES_REQUESTED) {

            throw ContentException.conflict(
                    "Version is locked in its current state");
        }
    }

    // =====================================================
    // VALIDATE URL
    // =====================================================

    private void url(String value) {

        try {
            URI uri = URI.create(Objects.requireNonNull(value));

            if (!Set.of("http", "https").contains(uri.getScheme())
                    || uri.getHost() == null) {

                throw new IllegalArgumentException("Invalid URL");
            }

        } catch (Exception ex) {

            throw ContentException.bad(
                    "A valid HTTP/HTTPS external URL is required");
        }
    }

    // =====================================================
    // FIND CONTENT
    // =====================================================

    private Content content(UUID id) {

        return cRepo.findById(id)
                .orElseThrow(() ->
                        ContentException.missing("Content not found"));
    }

    // =====================================================
    // FIND VERSION
    // =====================================================

    private ContentVersion version(UUID id) {

        return vRepo.findById(id)
                .orElseThrow(() ->
                        ContentException.missing("Version not found"));
    }

    // =====================================================
    // VERSION RESPONSE
    // =====================================================


private VersionViewResponse convertToVersionViewResponse(
        ContentVersion contentVer) {

    return new VersionViewResponse(
            contentVer.getId(),
            contentVer.getContent().getId(),
            contentVer.getVersionNumber(),
            contentVer.getTitle(),
            contentVer.getDescription(),
            contentVer.getStatus(),
            contentVer.getContentType(),
            contentVer.getOriginalFileName(),
            contentVer.getMimeType(),
            contentVer.getFileSizeBytes(),
            contentVer.getPageCount(),
            contentVer.getExternalUrl(),
            mappingRepo.findByVersion_Id(contentVer.getId())
                    .stream()
                    .map(ContentVersionCurriculumSubtopicMapping::getSubtopicId)
                    .toList(),
            contentVer.getCreatedAt(),
            contentVer.getSubmittedAt(),
            contentVer.getApprovedAt(),
            contentVer.getPublishedAt()
    );
}


    // =====================================================
    // FEEDBACK RESPONSE
    // =====================================================

    private FeedbackViewResponse convertToFeedbackViewResponse(
            Feedback fb) {

        return new FeedbackViewResponse(
                fb.getId(),
                fb.getPageNumber(),
                fb.getAnchorText(),
                fb.getComment(),
                fb.getSeverity(),
                fb.getStatus(),
                fb.getCreatedBy(),
                fb.getCreatedAt(),
                fb.getResolvedBy(),
                fb.getResolvedAt(),
                fb.getResolutionNote());
    }
}
