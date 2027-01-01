
package com.primus.content.security;

import java.util.UUID;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

    private final SecretKey signingKey;

    public JwtService(
            @Value("${security.jwt.secret}") String secret) {

        if (secret == null || secret.isBlank()) {
            throw new IllegalArgumentException(
                    "JWT secret must be configured");
        }

        byte[] keyBytes = Decoders.BASE64.decode(secret);
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
    }

    public Claims extractClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public UUID extractUserId(String token) {
        Claims claims = extractClaims(token);

        String userId = claims.get("userId", String.class);

        if (userId == null || userId.isBlank()) {
            throw new JwtException("JWT userId claim is missing");
        }

        try {
            return UUID.fromString(userId);
        } catch (IllegalArgumentException ex) {
            throw new JwtException("Invalid JWT userId claim", ex);
        }
    }

    public String extractEmail(String token) {
        String email = extractClaims(token).getSubject();

        if (email == null || email.isBlank()) {
            throw new JwtException("JWT subject is missing");
        }

        return email;
    }

    public boolean isTokenValid(String token) {
        try {
            Claims claims = extractClaims(token);

            return claims.getSubject() != null
                    && !claims.getSubject().isBlank()
                    && claims.get("userId", String.class) != null;
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }
}
