package com.qeai.service;

import com.qeai.model.FlowchartRequest;
import com.qeai.model.FlowchartResponse;
import com.qeai.model.TestScenario;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class FlowchartService {

    private final AnthropicService anthropicService;

    private static final List<String> REQUIRED_CATEGORIES = List.of(
            "smoke", "functional", "regression", "performance", "sanity"
    );

    private static final String SYSTEM_PROMPT = """
            You are an expert QA architect who creates visual test coverage diagrams using Mermaid.js.
            
            Generate a Mermaid.js flowchart that shows the test automation coverage for the given application \
            and test scenarios.
            
            The flowchart MUST:
            1. Start with a top-level node for the application name
            2. Branch into test type categories (Smoke, Functional, Regression, Performance, Sanity)
            3. Each category should show the number of test cases
            4. Show individual test scenarios under their categories
            5. Use different node shapes for different levels:
               - Application: stadium shape (([name]))
               - Categories: rounded rectangle ((name))
               - Test scenarios: rectangle [name]
               - Priority: hexagon {{priority}}
            6. Use appropriate styling with classDef for colors:
               - smoke: green
               - functional: blue
               - regression: orange
               - performance: purple
               - sanity: teal
            7. Use the 'graph TD' (top-down) direction
            
            Return ONLY the Mermaid.js code, starting with 'graph TD'. \
            No markdown fences, no explanations.""";

    /**
     * Generates a Mermaid.js flowchart showing test automation coverage,
     * and calculates coverage summary statistics.
     */
    public FlowchartResponse generateFlowchart(FlowchartRequest request) {
        log.info("Generating coverage flowchart for application: {}, scenarios: {}",
                request.getApplicationName(), request.getScenarios().size());

        var userPrompt = buildUserPrompt(request);
        var aiResponse = anthropicService.callAnthropic(SYSTEM_PROMPT, userPrompt);
        var mermaidCode = cleanMermaidResponse(aiResponse);
        var coverageSummary = calculateCoverageSummary(request.getScenarios());
        var overallCoverage = calculateOverallCoverage(coverageSummary);

        log.info("Generated flowchart with coverage summary: {}, overall: {}%",
                coverageSummary, overallCoverage);

        return FlowchartResponse.builder()
                .mermaidCode(mermaidCode)
                .coverageSummary(coverageSummary)
                .overallCoverage(overallCoverage)
                .build();
    }

    private String buildUserPrompt(FlowchartRequest request) {
        var prompt = new StringBuilder();
        prompt.append("Application: ").append(request.getApplicationName()).append("\n\n");
        prompt.append("Test Scenarios (%d total):\n\n".formatted(request.getScenarios().size()));

        var grouped = request.getScenarios().stream()
                .collect(Collectors.groupingBy(
                        s -> s.getCategory() != null ? s.getCategory().toLowerCase() : "functional",
                        LinkedHashMap::new,
                        Collectors.toList()
                ));

        for (var entry : grouped.entrySet()) {
            prompt.append("Category: ").append(entry.getKey().toUpperCase())
                    .append(" (").append(entry.getValue().size()).append(" tests)\n");

            for (var scenario : entry.getValue()) {
                prompt.append("  - [").append(scenario.getId()).append("] ")
                        .append(scenario.getTitle())
                        .append(" (Priority: ").append(scenario.getPriority()).append(")\n");
            }
            prompt.append("\n");
        }

        if (request.getCustomPrompt() != null && !request.getCustomPrompt().isBlank()) {
            prompt.append("\nCustom Prompt:\n")
                    .append(request.getCustomPrompt())
                    .append("\n");
        }

        prompt.append("Please generate a comprehensive Mermaid.js flowchart showing the test coverage structure.");
        return prompt.toString();
    }

    /**
     * Calculates the coverage summary: number of test scenarios per category.
     */
    private Map<String, Integer> calculateCoverageSummary(List<TestScenario> scenarios) {
        var summary = new LinkedHashMap<String, Integer>();
        REQUIRED_CATEGORIES.forEach(cat -> summary.put(cat, 0));

        for (var scenario : scenarios) {
            var category = scenario.getCategory() != null
                    ? scenario.getCategory().toLowerCase().trim()
                    : "functional";

            summary.merge(category, 1, Integer::sum);
        }

        return summary;
    }

    /**
     * Calculates the overall coverage percentage based on which categories have tests.
     * Each of the 5 categories contributes 20% to overall coverage.
     */
    private double calculateOverallCoverage(Map<String, Integer> coverageSummary) {
        long coveredCategories = REQUIRED_CATEGORIES.stream()
                .filter(cat -> coverageSummary.getOrDefault(cat, 0) > 0)
                .count();

        double coverage = (coveredCategories / (double) REQUIRED_CATEGORIES.size()) * 100.0;
        return Math.round(coverage * 10.0) / 10.0;
    }

    /**
     * Strips markdown code fences from the Mermaid response.
     */
    private String cleanMermaidResponse(String response) {
        var cleaned = response.trim();

        if (cleaned.startsWith("```mermaid")) {
            cleaned = cleaned.substring(10);
        } else if (cleaned.startsWith("```")) {
            cleaned = cleaned.substring(3);
        }

        if (cleaned.endsWith("```")) {
            cleaned = cleaned.substring(0, cleaned.length() - 3);
        }

        return cleaned.trim();
    }
}
