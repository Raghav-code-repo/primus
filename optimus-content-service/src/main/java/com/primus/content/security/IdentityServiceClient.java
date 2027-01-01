
package com.primus.content.security;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.primus.content.dto.security.CurrentAuthoritiesResponse;

@Service
public class IdentityServiceClient {

    private final RestClient restClient;

    public IdentityServiceClient(
            RestClient.Builder restClientBuilder,
            @Value("${identity.service.base-url}") String identityServiceBaseUrl) {

        this.restClient = restClientBuilder
                .baseUrl(identityServiceBaseUrl)
                .build();
    }

    public CurrentAuthoritiesResponse getCurrentAuthorities(String token) {

        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException("JWT token cannot be blank");
        }

        CurrentAuthoritiesResponse response = restClient.get()
                .uri("/api/auth/permissions")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .retrieve()
                .body(CurrentAuthoritiesResponse.class);

        if (response == null || response.authorities() == null) {
            throw new IllegalStateException(
                    "Invalid response received from Identity Service");
        }

        return new CurrentAuthoritiesResponse(
                response.subject(),
                List.copyOf(response.authorities()));
    }
}
