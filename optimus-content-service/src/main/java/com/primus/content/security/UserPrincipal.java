
package com.primus.content.security;

import java.security.Principal;
import java.util.UUID;

public class UserPrincipal implements Principal {

    private final UUID userId;
    private final String email;

    public UserPrincipal(UUID userId, String email) {
        if (userId == null) {
            throw new IllegalArgumentException("User ID cannot be null");
        }

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Email cannot be blank");
        }

        this.userId = userId;
        this.email = email;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getEmail() {
        return email;
    }

    @Override
    public String getName() {
        return email;
    }
}
