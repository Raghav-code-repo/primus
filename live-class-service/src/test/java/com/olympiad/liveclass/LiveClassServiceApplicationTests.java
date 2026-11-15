package com.olympiad.liveclass;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

@SpringBootTest
@TestPropertySource(properties = {
    "node-classroom.internal-token=test-internal-token",
    "livekit.url=ws://localhost:7880",
    "livekit.api-key=test-api-key",
    "livekit.api-secret=test-api-secret-key"
})
class LiveClassServiceApplicationTests {
	@Test
	void contextLoads() {
	}
}
