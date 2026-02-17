package com.qeai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AutomationRequest {

    /** Framework: robotframework, jest, cucumber, newman */
    @NotBlank(message = "Framework must not be blank")
    private String framework;

    /** Preferred structured input */
    private List<TestScenario> scenarios;

    /** Backward-compatible plain text scenario input from older frontend */
    private String testScenario;

    private String applicationUrl;

    /** Technology: web, api, mobile */
    private String technology;

    private Map<String, String> elementLocators;

    /** Optional user instructions to guide generation */
    private String customPrompt;
}
