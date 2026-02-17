package com.qeai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FlowchartRequest {

    @NotEmpty(message = "Scenarios must not be empty")
    private List<TestScenario> scenarios;

    @NotBlank(message = "Application name must not be blank")
    private String applicationName;

    /** Optional user instructions for diagram style/focus */
    private String customPrompt;
}
