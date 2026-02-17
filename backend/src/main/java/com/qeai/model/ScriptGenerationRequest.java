package com.qeai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScriptGenerationRequest {

    @NotBlank(message = "Page URL must not be blank")
    private String pageUrl;

    private String pageDescription;

    @NotBlank(message = "Framework must not be blank")
    private String framework;

    private List<ElementInfo> elements;

    /** Optional user instructions to guide script generation */
    private String customPrompt;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ElementInfo {

        private String name;

        /** Type: button, input, link, dropdown, checkbox, radio, textarea, select, etc. */
        private String type;

        private String description;

        private String xpath;

        private String cssSelector;

        private String id;
    }
}
