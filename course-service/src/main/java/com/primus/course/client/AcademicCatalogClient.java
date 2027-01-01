package com.primus.course.client;

import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import com.primus.course.exception.ApiExceptions.NotFound;


import com.primus.course.dto.CurriculumMetadataResponse;

@Component
public class AcademicCatalogClient {
	private final RestClient client;

	public AcademicCatalogClient(RestClient.Builder builder, org.springframework.core.env.Environment env) {
		client = builder.baseUrl(env.getProperty("clients.academic-catalog.base-url", "http://localhost:8082")).build();
	}

	public boolean curriculumVersionExists(UUID id) {
		
		Boolean versionExists = false;
		try {
			versionExists = client.get().uri("/api/v1/curriculums/{id}/exists", id).retrieve().body(Boolean.class);
		} catch (RestClientException e) {
			e.printStackTrace();
			throw new RestClientException("Academic catalog service is not available");
		}
		
		return Boolean.TRUE.equals(versionExists);
	}
	
	public CurriculumMetadataResponse getCurriculumMetadata(UUID id) {
		
		CurriculumMetadataResponse entity = null;
		try {
			entity = client.get().uri("/api/v1/curriculums/{id}/metadata", id).
					accept(MediaType.APPLICATION_JSON).
					retrieve().body(CurriculumMetadataResponse.class);
		} catch (HttpClientErrorException.NotFound e) {
			throw new NotFound("Curriculum version not found in Academic Catalog: " + id);
		} catch (RestClientException e) {
			e.printStackTrace();
			throw new RestClientException("Academic catalog service is not available");
		}
		
		return entity;
	}

	public boolean subtopicBelongsToTargets(UUID subtopicId, Set<UUID> targetVersionIds) {
		// Contract: catalog service validates that the subtopic belongs to one of the
		// supplied curriculum versions.
		
		Boolean subtopicMappedToTarget = false;
		try {
			subtopicMappedToTarget = client.post().uri("/api/v1/curriculum-subtopics/validate-target")
					.body(Map.of("subtopicId", subtopicId, "curriculumVersionIds", targetVersionIds)).retrieve()
					.body(Boolean.class);
		} catch (RestClientException e) {
			e.printStackTrace();
			throw new RestClientException("Academic catalog service is not available");
		}
		return Boolean.TRUE.equals(subtopicMappedToTarget);
	}
}

