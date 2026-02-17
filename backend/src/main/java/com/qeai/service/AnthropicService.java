package com.qeai.service;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;
import com.qeai.config.AnthropicConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import okhttp3.*;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

@Service
@Slf4j
@RequiredArgsConstructor
public class AnthropicService {

    private final AnthropicConfig anthropicConfig;
    private final ObjectMapper objectMapper;

    private static final MediaType JSON_MEDIA_TYPE = MediaType.parse("application/json; charset=utf-8");
    private static final int TIMEOUT_SECONDS = 120;

    /**
     * Calls the Anthropic Messages API with the given system and user prompts.
     *
     * @param systemPrompt the system-level instruction prompt
     * @param userPrompt   the user-level message prompt
     * @return the text content from the AI response
     */
    public String callAnthropic(String systemPrompt, String userPrompt) {
        log.info("Calling Anthropic API with model: {}", anthropicConfig.getModel());
        log.debug("System prompt length: {}, User prompt length: {}",
                systemPrompt.length(), userPrompt.length());

        var client = new OkHttpClient.Builder()
                .connectTimeout(TIMEOUT_SECONDS, TimeUnit.SECONDS)
                .readTimeout(TIMEOUT_SECONDS, TimeUnit.SECONDS)
                .writeTimeout(TIMEOUT_SECONDS, TimeUnit.SECONDS)
                .build();

        try {
            var requestBody = buildRequestBody(systemPrompt, userPrompt);

            var request = new Request.Builder()
                    .url(anthropicConfig.getApiUrl())
                    .addHeader("x-api-key", anthropicConfig.getApiKey())
                    .addHeader("anthropic-version", anthropicConfig.getVersion())
                    .addHeader("Content-Type", "application/json")
                    .post(RequestBody.create(requestBody, JSON_MEDIA_TYPE))
                    .build();

            log.debug("Sending request to: {}", anthropicConfig.getApiUrl());

            try (var response = client.newCall(request).execute()) {
                if (!response.isSuccessful()) {
                    var errorBody = response.body() != null ? response.body().string() : "No response body";
                    log.error("Anthropic API returned error. Status: {}, Body: {}", response.code(), errorBody);
                    throw new RuntimeException("Anthropic API error (HTTP %d): %s".formatted(response.code(), errorBody));
                }

                var responseBody = response.body() != null ? response.body().string() : "";
                log.debug("Received response from Anthropic API, length: {}", responseBody.length());

                return extractContent(responseBody);
            }
        } catch (IOException e) {
            log.error("IOException while calling Anthropic API: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to communicate with Anthropic API: " + e.getMessage(), e);
        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            log.error("Unexpected error while calling Anthropic API: {}", e.getMessage(), e);
            throw new RuntimeException("Unexpected error during Anthropic API call: " + e.getMessage(), e);
        }
    }

    /**
     * Builds the JSON request body for the Anthropic Messages API.
     */
    private String buildRequestBody(String systemPrompt, String userPrompt) throws IOException {
        ObjectNode root = objectMapper.createObjectNode();
        root.put("model", anthropicConfig.getModel());
        root.put("max_tokens", 4096);

        // System prompt is a top-level field in the Anthropic API
        root.put("system", systemPrompt);

        // Only user messages in the messages array
        ArrayNode messages = objectMapper.createArrayNode();

        var userMessage = objectMapper.createObjectNode();
        userMessage.put("role", "user");
        userMessage.put("content", userPrompt);
        messages.add(userMessage);

        root.set("messages", messages);

        return objectMapper.writeValueAsString(root);
    }

    /**
     * Extracts the text content from the Anthropic API response JSON.
     * Anthropic response format: { "content": [ { "type": "text", "text": "..." } ] }
     */
    private String extractContent(String responseBody) throws IOException {
        var root = objectMapper.readTree(responseBody);

        var content = root.get("content");
        if (content == null || !content.isArray() || content.isEmpty()) {
            log.error("Anthropic response has no content. Response: {}", responseBody);
            throw new RuntimeException("Anthropic response contained no content");
        }

        var firstBlock = content.get(0);
        var text = firstBlock.get("text");
        if (text == null) {
            log.error("Anthropic response content block has no text. Response: {}", responseBody);
            throw new RuntimeException("Anthropic response content block contained no text");
        }

        var result = text.asString();
        log.info("Successfully extracted Anthropic response content, length: {}", result.length());
        return result;
    }
}
