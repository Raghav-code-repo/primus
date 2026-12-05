package com.primus.content.dto;

import java.util.List;
import java.util.UUID;

import com.primus.content.entity.ContentType;

public record ContentViewResponse(
		UUID id, 
		String contentCode, 
		String contentTitle, 
		String contentDescription, 
		ContentType contentType,
		String ownerUserId,
		List<VersionViewResponse> versions) {
}