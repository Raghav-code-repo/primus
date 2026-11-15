package com.olympiad.liveclass.integration.node;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import com.olympiad.liveclass.exception.NodeUnavailableException;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Component
public class NodeClassroomClient {

    private final RestTemplate restTemplate;
    private final String baseUrl;
    private final String internalToken;

    public NodeClassroomClient(
            @Value("${node-classroom.base-url:http://localhost:8091}") String baseUrl,
            @Value("${node-classroom.internal-token:}") String internalToken) {
        this.restTemplate = new RestTemplate();
        this.baseUrl = baseUrl;
        this.internalToken = internalToken;
    }

    public Map<String, Object> createOrGetSession(String classId) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-internal-token", internalToken);
        HttpEntity<Void> entity = new HttpEntity<>(headers);
        return restTemplate.postForObject(
                baseUrl + "/internal/classrooms/" + classId + "/session",
                entity,
                Map.class);
    }

    /**
     * Ask Node to start recording for a class.
     * Returns the Node response body, or throws if Node is unreachable.
     */
    public Map<String, Object> startRecording(UUID recordingId, UUID classId, String roomName) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-internal-token", internalToken);

        Map<String, Object> body = Map.of(
                "recordingId", recordingId.toString(),
                "classId", classId.toString(),
                "roomName", roomName
        );
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
        return restTemplate.postForObject(
                baseUrl + "/internal/recordings/start",
                entity,
                Map.class);
    }

    /**
     * Ask Node to stop a recording.
     * Returns the Node response body, or throws if Node is unreachable.
     */
    public Map<String, Object> stopRecording(UUID recordingId, String egressId) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-internal-token", internalToken);

        Map<String, Object> body = Map.of(
                "recordingId", recordingId.toString(),
                "egressId", egressId
        );
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
        return restTemplate.postForObject(
                baseUrl + "/internal/recordings/stop",
                entity,
                Map.class);
    }

    /**
     * Query Node for the current status of a tracked Egress job.
     * Used for reconciliation of stale recording lifecycle state.
     * Returns empty when Node has no record of the Egress job (process gone).
     */
    public Optional<Map<String, Object>> getEgressStatus(String egressId) {
        HttpHeaders headers = new HttpHeaders();
        headers.set("x-internal-token", internalToken);
        HttpEntity<Void> entity = new HttpEntity<>(headers);
        ResponseEntity<List<Map<String, Object>>> response;
        try {
            response = restTemplate.exchange(
                    baseUrl + "/internal/recordings",
                    HttpMethod.GET,
                    entity,
                    new ParameterizedTypeReference<List<Map<String, Object>>>() {}
            );
        } catch (RestClientException ex) {
            throw new NodeUnavailableException(
                    "Node recording service unreachable while querying Egress status: "
                            + sanitized(ex));
        }
        List<Map<String, Object>> jobs = response.getBody();
        if (jobs == null) {
            return Optional.empty();
        }
        return jobs.stream()
                .filter(job -> egressId.equals(String.valueOf(job.getOrDefault("egressId", ""))))
                .findFirst();
    }

    private String sanitized(RestClientException ex) {
        if (ex instanceof org.springframework.web.client.HttpClientErrorException clientError) {
            return "Node returned HTTP " + clientError.getStatusCode().value();
        }
        if (ex instanceof org.springframework.web.client.HttpServerErrorException serverError) {
            return "Node returned HTTP " + serverError.getStatusCode().value();
        }
        return ex.getClass().getSimpleName();
    }
}
