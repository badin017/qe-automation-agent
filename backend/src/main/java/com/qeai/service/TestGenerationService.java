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

    private static final String JSON_REPAIR_SYSTEM_PROMPT = """
            You are a strict JSON transformer.
            Convert the provided test case content into the exact JSON structure below.
            Return ONLY valid JSON (no markdown, no prose):
            {
              "scenarios": [
                {
                  "id": "TC-001",
                  "title": "string",
                  "description": "string",
                  "category": "smoke|functional|regression|performance|sanity",
                  "priority": "high|medium|low",
                  "steps": ["string"],
                  "expectedResult": "string",
                  "tags": ["string"]
                }
              ],
              "summary": "string"
            }
            Rules:
            - Keep scenario intent from source content.
            - If source has table format, map rows to scenarios.
            - Ensure at least 10 scenarios where possible.
            - Include positive and negative tests.
            """;

    /**
     * Generates test scenarios from the given requirements by calling Anthropic.
     */
    public TestGenerationResponse generateTests(TestGenerationRequest request) {
        log.info("Generating test scenarios for application: {}, module: {}",
                request.getApplicationName(), request.getModuleName());

        var userPrompt = buildUserPrompt(request);
        var aiResponse = anthropicService.callAnthropic(SYSTEM_PROMPT, userPrompt);

        try {
            return parseGenerationResponse(aiResponse);
        } catch (Exception e) {
            log.error("Failed to parse AI response into test scenarios: {}", e.getMessage(), e);
            log.debug("Raw AI response: {}", aiResponse);
            try {
                var repairedResponse = anthropicService.callAnthropic(
                        JSON_REPAIR_SYSTEM_PROMPT,
                        buildRepairPrompt(request, aiResponse)
                );
                var parsed = parseGenerationResponse(repairedResponse);
                parsed.setSummary(parsed.getSummary() + " (repaired from non-JSON model output)");
                return parsed;
            } catch (Exception repairError) {
                log.error("Repair pass failed: {}", repairError.getMessage(), repairError);
                return buildFallbackResponse(request);
            }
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

        if (request.getCustomPrompt() != null && !request.getCustomPrompt().isBlank()) {
            prompt.append("\nCustom Prompt:\n").append(request.getCustomPrompt()).append("\n");
            prompt.append("""
                    
                    IMPORTANT: The custom prompt may change test content and coverage,
                    but must NOT change output format. Output must remain strict JSON only.
                    """);
        }

        prompt.append("\nPlease generate comprehensive test scenarios covering smoke, functional, regression, performance, and sanity categories.");
        return prompt.toString();
    }

    private TestGenerationResponse parseGenerationResponse(String rawResponse) throws Exception {
        var cleanedResponse = cleanJsonResponse(rawResponse);
        var responseNode = objectMapper.readTree(cleanedResponse);

        JsonNode scenariosNode = responseNode.get("scenarios");
        if (scenariosNode == null || !scenariosNode.isArray() || scenariosNode.isEmpty()) {
            throw new IllegalArgumentException("Response JSON missing non-empty 'scenarios' array");
        }

        List<TestScenario> scenarios = objectMapper.convertValue(
                scenariosNode,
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
    }

    private String buildRepairPrompt(TestGenerationRequest request, String invalidModelResponse) {
        return """
                Application: %s
                Module: %s
                
                Original requirements:
                %s
                
                Model output to transform:
                %s
                """.formatted(
                request.getApplicationName(),
                request.getModuleName() != null ? request.getModuleName() : "N/A",
                request.getRequirements(),
                invalidModelResponse
        );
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

        String app = request.getApplicationName() != null ? request.getApplicationName() : "application";
        String appTag = app.toLowerCase().replaceAll("\\s+", "-");
        var scenarios = List.of(
                TestScenario.builder()
                        .id("TC-001")
                        .title("Login with valid credentials")
                        .description("Verify user can sign in successfully and reach homepage/dashboard")
                        .category("smoke")
                        .priority("high")
                        .steps(List.of("Open login page", "Enter valid username and password", "Click Login"))
                        .expectedResult("User lands on homepage/dashboard")
                        .tags(List.of("auth", "positive", appTag))
                        .build(),
                TestScenario.builder()
                        .id("TC-002")
                        .title("Login fails with invalid password")
                        .description("Verify application blocks login when password is wrong")
                        .category("functional")
                        .priority("high")
                        .steps(List.of("Open login page", "Enter valid username and invalid password", "Click Login"))
                        .expectedResult("Error message is shown and login is blocked")
                        .tags(List.of("auth", "negative", appTag))
                        .build(),
                TestScenario.builder()
                        .id("TC-003")
                        .title("Login fails with invalid username")
                        .description("Verify application blocks login when username is invalid")
                        .category("functional")
                        .priority("high")
                        .steps(List.of("Open login page", "Enter invalid username and valid password", "Click Login"))
                        .expectedResult("Error message is shown and login is blocked")
                        .tags(List.of("auth", "negative", appTag))
                        .build(),
                TestScenario.builder()
                        .id("TC-004")
                        .title("Regression check for authentication flow")
                        .description("Ensure recent changes did not break core auth journey")
                        .category("regression")
                        .priority("medium")
                        .steps(List.of("Run valid login flow", "Run invalid username/password flows", "Verify messages and redirects"))
                        .expectedResult("All auth paths behave correctly")
                        .tags(List.of("auth", "regression", appTag))
                        .build(),
                TestScenario.builder()
                        .id("TC-005")
                        .title("Sanity check after deployment")
                        .description("Quickly validate login page availability and core interactions")
                        .category("sanity")
                        .priority("medium")
                        .steps(List.of("Open login page", "Verify input fields and login button", "Submit empty form"))
                        .expectedResult("UI loads and basic validations are active")
                        .tags(List.of("sanity", "auth", appTag))
                        .build(),
                TestScenario.builder()
                        .id("TC-006")
                        .title("Authentication endpoint response time")
                        .description("Ensure login API responds within acceptable limits")
                        .category("performance")
                        .priority("low")
                        .steps(List.of("Trigger login API with valid payload", "Measure response time across multiple runs"))
                        .expectedResult("Average response time is within SLA threshold")
                        .tags(List.of("performance", "auth", appTag))
                        .build()
        );

        var categorized = new LinkedHashMap<String, List<TestScenario>>();
        ALL_CATEGORIES.forEach(cat -> categorized.put(cat, new ArrayList<>()));
        scenarios.forEach(s -> categorized.getOrDefault(s.getCategory(), categorized.get("functional")).add(s));

        return TestGenerationResponse.builder()
                .scenarios(scenarios)
                .summary("Fallback response generated due to non-JSON model output. Added multi-category baseline suite.")
                .categorizedTests(categorized)
                .build();
    }
}
