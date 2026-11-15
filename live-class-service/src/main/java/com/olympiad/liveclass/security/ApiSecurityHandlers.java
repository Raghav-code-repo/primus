
package com.olympiad.liveclass.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.olympiad.liveclass.exception.ApiError;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.io.IOException;

@Component
public class ApiSecurityHandlers
        implements AuthenticationEntryPoint, AccessDeniedHandler {

    private final ObjectMapper objectMapper;
    private static final Logger log =
        LoggerFactory.getLogger(ApiSecurityHandlers.class);

    public ApiSecurityHandlers(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    // No token, invalid authentication, or expired token
    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException exception
    ) throws IOException {
	Authentication authentication =
        SecurityContextHolder.getContext().getAuthentication();

Object originalException =
        request.getAttribute("jakarta.servlet.error.exception");

log.error(
        "AUTH_ENTRY_POINT: method={}, uri={}, dispatcherType={}, "
                + "originalUri={}, errorStatus={}, errorException={}, "
                + "authenticated={}, authenticationType={}",
        request.getMethod(),
        request.getRequestURI(),
        request.getDispatcherType(),
        request.getAttribute("jakarta.servlet.error.request_uri"),
        request.getAttribute("jakarta.servlet.error.status_code"),
        originalException == null
                ? null
                : originalException.getClass().getName(),
        authentication != null && authentication.isAuthenticated(),
        authentication == null
                ? null
                : authentication.getClass().getName()
);
        writeError(
                request,
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "Unauthorized",
                "Authentication is required or the access token is invalid."
        );
    }

    // Authenticated user lacks the required permission
    @Override
    public void handle(
            HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException exception
    ) throws IOException {

        writeError(
                request,
                response,
                HttpServletResponse.SC_FORBIDDEN,
                "Forbidden",
                "You do not have permission to perform this action."
        );
    }

    private void writeError(
            HttpServletRequest request,
            HttpServletResponse response,
            int status,
            String error,
            String message
    ) throws IOException {

        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);

        ApiError apiError = ApiError.of(
                status,
                error,
                message,
                request.getRequestURI()
        );

        objectMapper.writeValue(
                response.getOutputStream(),
                apiError
        );
    }
}
