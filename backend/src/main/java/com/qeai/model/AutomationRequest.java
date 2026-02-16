package com.qeai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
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

    @NotEmpty(message = "Scenarios must not be empty")
    private List<TestScenario> scenarios;

    private String applicationUrl;

    /** Technology: web, api, mobile */
    private String technology;

    private Map<String, String> elementLocators;
}
