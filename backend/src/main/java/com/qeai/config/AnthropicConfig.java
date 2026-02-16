package com.qeai.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "anthropic")
@Getter
@Setter
public class AnthropicConfig {

    private Api api = new Api();
    private String model;
    private String version;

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
