package com.primus.course.client;

import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.*;

@Component
public class ContentServiceClient {
	private final RestClient client;

	public ContentServiceClient(RestClient.Builder builder, org.springframework.core.env.Environment env) {
		client = builder.baseUrl(env.getProperty("clients.content.base-url", "http://localhost:8083")).build();
	}

	public boolean approvedAndPublished(UUID contentId, UUID versionId) {
		
		Boolean isContentPublished = false;
		try {
			isContentPublished = client.get().uri("/api/v1/content/{contentId}/versions/{versionId}/available", contentId, versionId)
					.retrieve().body(Boolean.class);
		} catch (RestClientException e) {
			e.printStackTrace();
			throw new RestClientException("Content service is not available");
		}
		return Boolean.TRUE.equals(isContentPublished);
	}
}