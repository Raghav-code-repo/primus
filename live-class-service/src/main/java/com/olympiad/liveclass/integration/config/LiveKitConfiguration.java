package com.olympiad.liveclass.integration.config;

import io.livekit.server.RoomServiceClient;

import jakarta.validation.Valid;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.validation.annotation.Validated;

@Configuration
@EnableConfigurationProperties(LiveKitProperties.class)
@Validated
public class LiveKitConfiguration {

    @Bean
    public RoomServiceClient roomServiceClient(
            @Valid LiveKitProperties properties) {

        return RoomServiceClient.createClient(
                properties.getUrl(),
                properties.getApiKey(),
                properties.getApiSecret()
        );
    }
}