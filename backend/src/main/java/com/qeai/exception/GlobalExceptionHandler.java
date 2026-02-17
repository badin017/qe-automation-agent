package com.qeai.exception;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.bind.MethodArgumentNotValidException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    private static final Pattern ANTHROPIC_ERROR_PATTERN =
            Pattern.compile("\"message\":\"([^\"]+)\"");

    /**
     * Handles bean validation errors and returns a clear 400 response.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidationException(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(FieldError::getDefaultMessage)
                .orElse("Invalid request payload.");

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", message);
        body.put("status", HttpStatus.BAD_REQUEST.value());
        body.put("error", "Bad Request");

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(body);
    }

    /**
     * Handles Anthropic API and other runtime errors, extracting user-friendly messages.
     * Returns a structured response the frontend can display.
     */
    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, Object>> handleRuntimeException(RuntimeException ex) {
        log.error("Request failed: {}", ex.getMessage());

        String userMessage = extractUserFriendlyMessage(ex.getMessage());

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", userMessage);
        body.put("status", HttpStatus.BAD_GATEWAY.value());
        body.put("error", "Service Error");

        return ResponseEntity
                .status(HttpStatus.BAD_GATEWAY)
                .body(body);
    }

    /**
     * Extracts a user-friendly message from Anthropic API error responses or exception text.
     */
    private String extractUserFriendlyMessage(String rawMessage) {
        if (rawMessage == null || rawMessage.isBlank()) {
            return "An unexpected error occurred. Please try again later.";
        }

        // Anthropic returns JSON with "message" field, e.g. credit balance too low
        Matcher matcher = ANTHROPIC_ERROR_PATTERN.matcher(rawMessage);
        if (matcher.find()) {
            return matcher.group(1);
        }

        // Common Anthropic/API error phrases
        if (rawMessage.contains("credit balance is too low")) {
            return "Your Anthropic API credit balance is too low. Please go to Plans & Billing at console.anthropic.com to upgrade or purchase credits.";
        }
        if (rawMessage.contains("invalid_api_key") || rawMessage.contains("authentication")) {
            return "Invalid Anthropic API key. Please set ANTHROPIC_API_KEY environment variable or update application.properties.";
        }
        if (rawMessage.contains("rate_limit") || rawMessage.contains("rate limit")) {
            return "API rate limit exceeded. Please wait a moment and try again.";
        }

        // For other errors, return a truncated version if it's very long
        if (rawMessage.length() > 200) {
            return rawMessage.substring(0, 197) + "...";
        }
        return rawMessage;
    }
}
