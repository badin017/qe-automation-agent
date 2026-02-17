package com.qeai.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestGenerationResponse {

    private List<TestScenario> scenarios;

    private String summary;

    /** Categorized tests: keys are smoke, functional, regression, performance, sanity */
    private Map<String, List<TestScenario>> categorizedTests;
}
