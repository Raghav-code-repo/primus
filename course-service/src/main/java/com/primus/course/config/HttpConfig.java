package com.primus.course.config;

import org.springframework.context.annotation.*;
import org.springframework.web.client.RestClient;

@Configuration
public class HttpConfig {
	@Bean
	RestClient.Builder restClientBuilder() {
		return RestClient.builder();
	}
}

