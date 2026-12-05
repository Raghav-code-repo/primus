package com.primus.content.helper;

import com.primus.content.dto.CreateContentRequest;
import com.primus.content.dto.NewVersionRequest;
import com.primus.content.entity.Content;
import com.primus.content.entity.ContentVersion;
import com.primus.content.entity.VersionStatus;

public class ContentHelper {
	
	public static Content mapToContent(CreateContentRequest cRequest) {
		Content content = new Content();
		
		content.setContentTitle(cRequest.contentTitle().trim());
		content.setContentDescription(cRequest.contentDescription());
		content.setContentType(cRequest.contentType());
		content.setOwnerUserId(cRequest.ownerUserId());
		content.setActive(cRequest.active());
		
		return content;
	}

	public static ContentVersion mapToContentVersion(Content content, int versionNo, NewVersionRequest newVersion) {
		
		ContentVersion cVersion = new ContentVersion();
		cVersion.setContent(content);
		cVersion.setVersionNumber(versionNo);
		cVersion.setTitle(content.getContentTitle());
		cVersion.setDescription(content.getContentDescription());
		cVersion.setContentType(content.getContentType());
		cVersion.setStatus(VersionStatus.DRAFT);
		cVersion.setChangeSummary(newVersion.changeSummary());
		cVersion.setCreatedBy(newVersion.createdBy());
		
		return cVersion;
	}

}
