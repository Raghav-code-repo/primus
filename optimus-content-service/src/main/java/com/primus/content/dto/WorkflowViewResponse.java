package com.primus.content.dto;

import java.time.Instant;

public record WorkflowViewResponse(
		String fromStatus, 
		String toStatus, 
		String action, 
		String actor, 
		String note, 
		Instant createdAt) {

}
