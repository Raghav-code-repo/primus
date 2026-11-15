package com.olympiad.liveclass.integration.config;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class LiveKitPropertiesValidationTest {

    private Validator validator;

    @BeforeEach
    void setUp() {
        validator = Validation.buildDefaultValidatorFactory().getValidator();
    }

    @Test
    void allRequiredFieldsBlankProducesThreeViolations() {
        LiveKitProperties properties = new LiveKitProperties();
        properties.setUrl("");
        properties.setApiKey("");
        properties.setApiSecret("");

        Set<ConstraintViolation<LiveKitProperties>> violations = validator.validate(properties);

        assertThat(violations).hasSize(3);
        assertThat(violations)
                .extracting(v -> v.getPropertyPath().toString())
                .containsExactlyInAnyOrder("url", "apiKey", "apiSecret");
    }

    @Test
    void missingUrlProducesViolation() {
        LiveKitProperties properties = new LiveKitProperties();
        properties.setUrl("");
        properties.setApiKey("api-key");
        properties.setApiSecret("api-secret");

        Set<ConstraintViolation<LiveKitProperties>> violations = validator.validate(properties);

        assertThat(violations).hasSize(1);
        assertThat(violations.iterator().next().getPropertyPath().toString()).isEqualTo("url");
    }

    @Test
    void missingApiKeyProducesViolation() {
        LiveKitProperties properties = new LiveKitProperties();
        properties.setUrl("ws://localhost:7880");
        properties.setApiKey("");
        properties.setApiSecret("api-secret");

        Set<ConstraintViolation<LiveKitProperties>> violations = validator.validate(properties);

        assertThat(violations).hasSize(1);
        assertThat(violations.iterator().next().getPropertyPath().toString()).isEqualTo("apiKey");
    }

    @Test
    void missingApiSecretProducesViolation() {
        LiveKitProperties properties = new LiveKitProperties();
        properties.setUrl("ws://localhost:7880");
        properties.setApiKey("api-key");
        properties.setApiSecret("");

        Set<ConstraintViolation<LiveKitProperties>> violations = validator.validate(properties);

        assertThat(violations).hasSize(1);
        assertThat(violations.iterator().next().getPropertyPath().toString()).isEqualTo("apiSecret");
    }

    @Test
    void whitespaceOnlyValuesAreRejected() {
        LiveKitProperties properties = new LiveKitProperties();
        properties.setUrl("   ");
        properties.setApiKey("\t");
        properties.setApiSecret("\n");

        Set<ConstraintViolation<LiveKitProperties>> violations = validator.validate(properties);

        assertThat(violations).hasSize(3);
    }

    @Test
    void nullValuesAreRejected() {
        LiveKitProperties properties = new LiveKitProperties();
        properties.setUrl(null);
        properties.setApiKey(null);
        properties.setApiSecret(null);

        Set<ConstraintViolation<LiveKitProperties>> violations = validator.validate(properties);

        assertThat(violations).hasSize(3);
    }

    @Test
    void validValuesProduceNoViolations() {
        LiveKitProperties properties = new LiveKitProperties();
        properties.setUrl("ws://localhost:7880");
        properties.setApiKey("test-api-key");
        properties.setApiSecret("test-api-secret");

        Set<ConstraintViolation<LiveKitProperties>> violations = validator.validate(properties);

        assertThat(violations).isEmpty();
    }

    @Test
    void wsUrlAndTtlAreOptional() {
        LiveKitProperties properties = new LiveKitProperties();
        properties.setUrl("ws://localhost:7880");
        properties.setApiKey("test-api-key");
        properties.setApiSecret("test-api-secret");
        properties.setWsUrl(null);
        properties.setTokenTtlMillis(0);

        Set<ConstraintViolation<LiveKitProperties>> violations = validator.validate(properties);

        assertThat(violations).isEmpty();
    }
}
