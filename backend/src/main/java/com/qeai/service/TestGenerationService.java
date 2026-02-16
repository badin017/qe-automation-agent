package com.qeai.service;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.qeai.model.TestGenerationRequest;
import com.qeai.model.TestGenerationResponse;
import com.qeai.model.TestScenario;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class TestGenerationService {

    private final AnthropicService anthropicService;
    private final ObjectMapper objectMapper;

    private static final String SYSTEM_PROMPT = """
            You are an expert QA engineer and test architect. Your task is to generate comprehensive \
            test scenarios from the given requirements.
            
            You MUST return a valid JSON object with the following structure (no markdown, no extra text, ONLY JSON):
            {
              "scenarios": [
                {
                  "id": "TC-001",
                  "title": "Test scenario title",
                  "description": "Detailed description of what this test validates",
                  "category": "smoke|functional|regression|performance|sanity",
                  "priority": "high|medium|low",
                  "steps": [
                    "Step 1: Do something",
                    "Step 2: Do something else"
                  ],
                  "expectedResult": "Expected outcome of the test",
                  "tags": ["tag1", "tag2"]
                }
              ],
              "summary": "Brief summary of the generated test suite"
            }
            
            Guidelines for test generation:
            1. Generate a balanced mix of test categories:
               - smoke: Quick, critical path tests that verify basic functionality
               - functional: Detailed tests for specific features and user flows
               - regression: Tests to ensure existing functionality is not broken
               - performance: Tests related to response times, load, and scalability
               - sanity: Quick validation tests after builds or deployments
            2. Assign realistic priorities (high for critical paths, medium for important features, low for edge cases)
            3. Write clear, actionable test steps
            4. Include both positive and negative test scenarios
            5. Add relevant tags for filtering and organization
            6. Generate at least 10-15 test scenarios covering all categories
            7. Each test ID should be unique and follow the pattern TC-XXX""";

    private static final List<String> ALL_CATEGORIES = List.of(
            "smoke", "functional", "regression", "performance", "sanity"
    );

    /**
     * Generates test scenarios from the given requirements by calling Anthropic.
     */
    public TestGenerationResponse generateTests(TestGenerationRequest request) {
        log.info("Generating test scenarios for application: {}, module: {}",
                request.getApplicationName(), request.getModuleName());

        var userPrompt = buildUserPrompt(request);
        var aiResponse = anthropicService.callAnthropic(SYSTEM_PROMPT, userPrompt);

        try {
            var cleanedResponse = cleanJsonResponse(aiResponse);
            var responseNode = objectMapper.readTree(cleanedResponse);

            List<TestScenario> scenarios = objectMapper.convertValue(
                    responseNode.get("scenarios"),
                    new TypeReference<>() {}
            );

            var summary = responseNode.has("summary")
                    ? responseNode.get("summary").asString()
                    : "Generated %d test scenarios".formatted(scenarios.size());

            var categorizedTests = categorizeTestsMap(scenarios);

            log.info("Successfully generated {} test scenarios across {} categories",
                    scenarios.size(), categorizedTests.size());

            return TestGenerationResponse.builder()
                    .scenarios(scenarios)
                    .summary(summary)
                    .categorizedTests(categorizedTests)
                    .build();

        } catch (Exception e) {
            log.error("Failed to parse AI response into test scenarios: {}", e.getMessage(), e);
            log.debug("Raw AI response: {}", aiResponse);
            return buildFallbackResponse(request);
        }
    }

    /**
     * Re-categorizes existing test scenarios into the standard categories.
     */
    public TestGenerationResponse categorizeTests(List<TestScenario> scenarios) {
        var categorizedTests = categorizeTestsMap(scenarios);

        var summary = "Re-categorized %d scenarios: %s".formatted(
                scenarios.size(),
                categorizedTests.entrySet().stream()
                        .map(e -> e.getKey() + "=" + e.getValue().size())
                        .collect(Collectors.joining(", ")));

        return TestGenerationResponse.builder()
                .scenarios(scenarios)
                .summary(summary)
                .categorizedTests(categorizedTests)
                .build();
    }

    private String buildUserPrompt(TestGenerationRequest request) {
        var prompt = new StringBuilder();
        prompt.append("Application Name: ").append(request.getApplicationName()).append("\n");

        if (request.getModuleName() != null && !request.getModuleName().isBlank()) {
            prompt.append("Module: ").append(request.getModuleName()).append("\n");
        }

        prompt.append("\nRequirements:\n").append(request.getRequirements()).append("\n");

        if (request.getAdditionalContext() != null && !request.getAdditionalContext().isBlank()) {
            prompt.append("\nAdditional Context:\n").append(request.getAdditionalContext()).append("\n");
        }

        prompt.append("\nPlease generate comprehensive test scenarios covering smoke, functional, regression, performance, and sanity categories.");
        return prompt.toString();
    }

    private Map<String, List<TestScenario>> categorizeTestsMap(List<TestScenario> scenarios) {
        var categorized = new LinkedHashMap<String, List<TestScenario>>();
        ALL_CATEGORIES.forEach(cat -> categorized.put(cat, new ArrayList<>()));

        for (var scenario : scenarios) {
            var category = scenario.getCategory() != null
                    ? scenario.getCategory().toLowerCase().trim()
                    : "functional";

            if (!categorized.containsKey(category)) {
                category = "functional";
            }

            categorized.get(category).add(scenario);
        }

        return categorized;
    }

    /**
     * Strips markdown code fences and extra whitespace from the AI response.
     */
    private String cleanJsonResponse(String response) {
        var cleaned = response.trim();

        if (cleaned.startsWith("```json")) {
            cleaned = cleaned.substring(7);
        } else if (cleaned.startsWith("```")) {
            cleaned = cleaned.substring(3);
        }

        if (cleaned.endsWith("```")) {
            cleaned = cleaned.substring(0, cleaned.length() - 3);
        }

        return cleaned.trim();
    }

    /**
     * Builds a fallback response when AI response parsing fails.
     */
    private TestGenerationResponse buildFallbackResponse(TestGenerationRequest request) {
        log.warn("Using fallback response for application: {}", request.getApplicationName());

        var fallbackScenario = TestScenario.builder()
                .id("TC-001")
                .title("Verify basic functionality of " + request.getApplicationName())
                .description("Basic smoke test to verify the application loads and primary features work")
                .category("smoke")
                .priority("high")
                .steps(List.of(
                        "Step 1: Open the application",
                        "Step 2: Verify the main page loads successfully",
                        "Step 3: Check that primary navigation elements are visible",
                        "Step 4: Verify no errors in the browser console"
                ))
                .expectedResult("Application loads successfully with all primary elements visible")
                .tags(List.of("smoke", "basic", request.getApplicationName().toLowerCase()))
                .build();

        var scenarios = List.of(fallbackScenario);
        var categorized = new LinkedHashMap<String, List<TestScenario>>();
        categorized.put("smoke", new ArrayList<>(scenarios));
        ALL_CATEGORIES.stream()
                .filter(cat -> !cat.equals("smoke"))
                .forEach(cat -> categorized.put(cat, new ArrayList<>()));

        return TestGenerationResponse.builder()
                .scenarios(scenarios)
                .summary("Fallback response generated due to AI parsing error. Please try again.")
                .categorizedTests(categorized)
                .build();
    }
}
