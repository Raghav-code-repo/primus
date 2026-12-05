package com.primus.content.intergration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.*;

import com.primus.content.exception.ContentException;


import java.util.*;


@Component
public class AcademicCatalogClient {
	private static final Logger log = LoggerFactory.getLogger(AcademicCatalogClient.class);
	private final RestClient client;

	AcademicCatalogClient(@Value("${app.academic-catalog.base-url}") String url) {
		log.info("Show me academic service URL:"+url);
		client = RestClient.builder().baseUrl(url).build();
		log.info("Rester client is:"+client.toString());
	}

	public void validate(UUID id) {
		try {
			client.get().uri("/api/v1/curriculum-subtopics/{id}", id).retrieve().toBodilessEntity();
		} catch (HttpClientErrorException.NotFound e) {
			throw ContentException.bad("Curriculum subtopic not found in Academic Catalog: " + id);
		} catch (RestClientException e) {
			e.printStackTrace();
			throw new ContentException(org.springframework.http.HttpStatus.BAD_GATEWAY,
					"Academic Catalog service unavailable or contract mismatch");
		}
	}
}

