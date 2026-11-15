package com.olympiad.liveclass.repository;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

/**
 * Verifies Hibernate's {@code ddl-auto: validate} passes against the migrated
 * schema, proving the {@link LiveClassRecording} entity mapping is aligned
 * with the V9 Flyway schema.
 */
@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = "spring.jpa.hibernate.ddl-auto=validate")
class LiveClassRecordingHibernateValidationTest {

    @Test
    void contextLoadsWithValidatedSchema() {
        // If Hibernate schema validation failed, the application context would
        // not start and this test would error.
    }
}
