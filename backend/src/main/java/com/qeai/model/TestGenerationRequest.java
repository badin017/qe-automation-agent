package com.qeai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestGenerationRequest {

    @NotBlank(message = "Requirements must not be blank")
    private String requirements;

    @NotBlank(message = "Application name must not be blank")
    private String applicationName;

    private String moduleName;

    private String additionalContext;

    /** Optional user instructions to refine scenario generation */
    private String customPrompt;
}
