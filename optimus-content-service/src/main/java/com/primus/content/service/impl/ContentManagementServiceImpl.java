package com.primus.content.service.impl;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import com.primus.content.dto.ContentViewResponse;
import com.primus.content.dto.CreateContentRequest;
import com.primus.content.dto.VersionViewResponse;
import com.primus.content.entity.Content;
import com.primus.content.entity.ContentType;
import com.primus.content.exception.ContentException;
import com.primus.content.helper.ContentHelper;
import com.primus.content.repository.ContentRepository;
import com.primus.content.repository.ContentVersionCurriculumSubtopicMappingRepository;
import com.primus.content.repository.VersionRepository;
import com.primus.content.service.ContentManagementService;

@Service
public class ContentManagementServiceImpl implements ContentManagementService {

	private static final Logger log = LoggerFactory.getLogger(ContentManagementServiceImpl.class);
	private final ContentRepository cRepo;
	private final VersionRepository vRepo;
	private final ContentVersionCurriculumSubtopicMappingRepository mappingRepo;
	
	public ContentManagementServiceImpl(ContentRepository cRepo, VersionRepository vRepo, ContentVersionCurriculumSubtopicMappingRepository mappingRepo) {
		super();
		this.cRepo = cRepo;
		this.vRepo = vRepo;
		this.mappingRepo = mappingRepo;
	}
	
	@Override
	public ContentViewResponse create(CreateContentRequest cRequest) {
		String subCode = cRequest.contentCode().trim().toUpperCase(Locale.ROOT);
		log.info("Content for subject:"+subCode);
		if (cRepo.existsByContentCodeIgnoreCase(subCode))
			throw ContentException.conflict("Content code already exists");
		Content content = ContentHelper.mapToContent(cRequest);
		String cotentCode = generateContentCode(subCode, cRequest.contentType());
		content.setContentCode(cotentCode);
		content = cRepo.save(content);
		return convertToCotentViewResponse(content);
	}
	
//	Get all Contents and corresponding versions
	@Override
	public List<ContentViewResponse> list() {
		return cRepo.findAll().stream().map(this::convertToCotentViewResponse).toList();
	}

//	For a given content get the Content and corresponding versions
	@Override
	public ContentViewResponse get(UUID id) {
		return convertToCotentViewResponse(content(id));
	}

	private Content content(UUID id) {
		return cRepo.findById(id).orElseThrow(() -> ContentException.missing("Content not found"));
	}

	private String generateContentCode(String subCode, ContentType type) {
		String sanitizedSubjectDomain = subCode.trim().toUpperCase().replaceAll("[^A-Z]", "");
		if (sanitizedSubjectDomain.length() < 2 || sanitizedSubjectDomain.length() > 4) {
			throw ContentException.conflict("Subject code must be 2 to 4 alphabetic characters:" + sanitizedSubjectDomain);
		}

		String typeCode = getTypeCodeForContentCreation(type);
		int year = java.time.Year.now(java.time.ZoneOffset.UTC).getValue();
		Long seq = cRepo.getNextContentSequence();

		// Output example: MATH-VID-2026-00042
		return String.format("%s-%s-%d-%05d", sanitizedSubjectDomain, typeCode, year, seq);
	}

	private String getTypeCodeForContentCreation(ContentType type) {
		String typeCode;
		switch (type) {
		case PDF_DOCUMENT:
			typeCode = "PDF";
			break;
		case VIDEO:
			typeCode = "VID";
			break;
		case NOTE:
			typeCode = "NOT";
			break;
		case WORKSHEET:
			typeCode = "WKS";
			break;
		case EXTERNAL_LINK:
			typeCode = "EXL";
			break;
		case PRESENTATION:
			typeCode = "PER";
			break;
		case QUIZ:
			typeCode = "QUZ";
			break;
		case OTHER:
			typeCode = "OTR";
			break;
		default:
			throw ContentException.conflict("Unknown ContentType: " + type);
		}
		return typeCode;
	}
	
	private ContentViewResponse convertToCotentViewResponse(Content c) {
		var contentVersions = vRepo.findByContent_IdOrderByVersionNumberDesc(c.getId()).stream()
				.map(versionView -> new VersionViewResponse(versionView.getId(), c.getId(), versionView.getVersionNumber(), versionView.getTitle(), versionView.getDescription(), versionView.getStatus(), versionView.getContentType(),
						versionView.getOriginalFileName(), versionView.getMimeType(), versionView.getFileSizeBytes(), versionView.getPageCount(), versionView.getExternalUrl(),
						mappingRepo.findByVersion_Id(versionView.getId()).stream().map(mapping -> mapping.getSubtopicId()).toList(), versionView.getCreatedAt(),
						versionView.getSubmittedAt(), versionView.getApprovedAt(), versionView.getPublishedAt()))
				.toList();
		return new ContentViewResponse(c.getId(), c.getContentCode(), c.getContentTitle(), c.getContentDescription(), c.getContentType(), c.getOwnerUserId(), contentVersions);
	}


}
