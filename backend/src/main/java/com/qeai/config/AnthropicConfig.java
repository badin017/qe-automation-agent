package com.qeai.config;

import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "anthropic")
@Getter
@Setter
@Slf4j
public class AnthropicConfig {

    private Api api = new Api();
    private String model;
    private String version;

    @PostConstruct
    public void init() {
        // Env var overrides config - use when key in props doesn't match account with credits
        var envKey = System.getenv("ANTHROPIC_API_KEY");
        if (envKey != null && !envKey.isBlank()) {
            api.setKey(envKey.trim());
            log.info("Using Anthropic API key from ANTHROPIC_API_KEY (masked: {}...{})",
                    maskStart(envKey, 12), maskEnd(envKey, 4));
        } else if (api.getKey() != null && !api.getKey().isBlank()) {
            var k = api.getKey();
            log.info("Using Anthropic API key from config (masked: {}...{})",
                    maskStart(k, 12), maskEnd(k, 4));
        }
    }

    private static String maskStart(String s, int len) {
        return s.length() <= len ? "***" : s.substring(0, len);
    }

    private static String maskEnd(String s, int len) {
        return s.length() <= len ? "***" : s.substring(s.length() - len);
    }

    @Getter
    @Setter
    public static class Api {
        private String key;
        private String url;
    }

    public String getApiKey() {
        return api.getKey();
    }

    public String getApiUrl() {
        return api.getUrl();
    }
}
