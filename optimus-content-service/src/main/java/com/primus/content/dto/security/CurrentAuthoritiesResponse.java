package com.primus.content.dto.security;

import java.util.List;

public record CurrentAuthoritiesResponse(
        String subject,
        List<String> authorities) {
}