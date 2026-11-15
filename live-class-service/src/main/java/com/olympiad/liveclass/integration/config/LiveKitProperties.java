package com.olympiad.liveclass.integration.config;

import jakarta.validation.constraints.NotBlank;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "livekit")
public class LiveKitProperties {

    @NotBlank(message = "livekit.url is required")
    private String url;

    @NotBlank(message = "livekit.api-key is required")
    private String apiKey;

    @NotBlank(message = "livekit.api-secret is required")
    private String apiSecret;
    private String wsUrl;
    private long tokenTtlMillis = 1800000;

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }

    public String getApiKey() {
        return apiKey;
    }

    public void setApiKey(String apiKey) {
        this.apiKey = apiKey;
    }

    public String getApiSecret() {
        return apiSecret;
    }

    public void setApiSecret(String apiSecret) {
        this.apiSecret = apiSecret;
    }

    public String getWsUrl() {
        return wsUrl;
    }

    public void setWsUrl(String wsUrl) {
        this.wsUrl = wsUrl;
    }

    public long getTokenTtlMillis() {
        return tokenTtlMillis;
    }

    public void setTokenTtlMillis(long tokenTtlMillis) {
        this.tokenTtlMillis = tokenTtlMillis;
    }
}