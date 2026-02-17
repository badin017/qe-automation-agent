package com.qeai.service;

import com.qeai.model.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
public class AutomationService {

    private final AnthropicService anthropicService;

    /**
     * Generates automation code for the given framework and test scenarios.
     */
    public AutomationResponse generateAutomation(AutomationRequest request) {
        int scenarioCount = request.getScenarios() != null ? request.getScenarios().size() : 0;
        log.info("Generating automation code for framework: {}, technology: {}, scenarios: {}",
                request.getFramework(), request.getTechnology(), scenarioCount);

        boolean hasScenarioList = request.getScenarios() != null && !request.getScenarios().isEmpty();
        boolean hasScenarioText = request.getTestScenario() != null && !request.getTestScenario().isBlank();
        if (!hasScenarioList && !hasScenarioText) {
            throw new RuntimeException("Provide at least one scenario via 'scenarios' or 'testScenario'.");
        }

        var systemPrompt = getSystemPromptForFramework(request.getFramework());
        var userPrompt = buildAutomationUserPrompt(request);
        var aiResponse = anthropicService.callAnthropic(systemPrompt, userPrompt);
        var cleanedCode = cleanCodeResponse(aiResponse);

        var response = AutomationResponse.builder()
                .framework(request.getFramework())
                .code(cleanedCode)
                .fileName(getFileName(request.getFramework()))
                .language(getLanguage(request.getFramework()))
                .dependencies(getDependencies(request.getFramework()))
                .setupInstructions(getSetupInstructions(request.getFramework()))
                .build();

        log.info("Successfully generated automation code for framework: {}, code length: {}",
                request.getFramework(), cleanedCode.length());

        return response;
    }

    /**
     * Generates a detailed automation script with XPath locators, CSS selectors,
     * wait strategies, and assertions based on page element information.
     */
    public AutomationResponse generateScript(ScriptGenerationRequest request) {
        log.info("Generating detailed script for page: {}, framework: {}, elements: {}",
                request.getPageUrl(), request.getFramework(),
                request.getElements() != null ? request.getElements().size() : 0);

        var systemPrompt = getScriptSystemPrompt(request.getFramework());
        var userPrompt = buildScriptUserPrompt(request);
        var aiResponse = anthropicService.callAnthropic(systemPrompt, userPrompt);
        var cleanedCode = cleanCodeResponse(aiResponse);

        var response = AutomationResponse.builder()
                .framework(request.getFramework())
                .code(cleanedCode)
                .fileName(getScriptFileName(request.getFramework(), request.getPageUrl()))
                .language(getLanguage(request.getFramework()))
                .dependencies(getDependencies(request.getFramework()))
                .setupInstructions(getSetupInstructions(request.getFramework()))
                .build();

        log.info("Successfully generated script for page: {}", request.getPageUrl());
        return response;
    }

    /**
     * Generates a Postman collection from an API endpoint URL or Swagger/OpenAPI spec.
     */
    public AutomationResponse generatePostmanCollection(PostmanGenerationRequest request) {
        log.info("Generating Postman collection from inputType: {}", request.getInputType());

        String systemPrompt;
        String userPrompt;

        if ("swagger".equalsIgnoreCase(request.getInputType())) {
            systemPrompt = POSTMAN_SWAGGER_SYSTEM_PROMPT;
            userPrompt = buildSwaggerUserPrompt(request);
        } else {
            systemPrompt = POSTMAN_ENDPOINT_SYSTEM_PROMPT;
            userPrompt = buildEndpointUserPrompt(request);
        }

        var aiResponse = anthropicService.callAnthropic(systemPrompt, userPrompt);
        var cleanedCode = cleanCodeResponse(aiResponse);

        var fileName = "swagger".equalsIgnoreCase(request.getInputType())
                ? "api_collection.json"
                : deriveFileNameFromEndpoint(request.getEndpointUrl());

        return AutomationResponse.builder()
                .framework("newman")
                .code(cleanedCode)
                .fileName(fileName)
                .language("json")
                .dependencies(getDependencies("newman"))
                .setupInstructions(getSetupInstructions("newman"))
                .build();
    }

    private String buildEndpointUserPrompt(PostmanGenerationRequest request) {
        var prompt = new StringBuilder();
        prompt.append("Generate a comprehensive Postman Collection for the following API endpoint.\n\n");
        prompt.append("Endpoint URL: ").append(request.getEndpointUrl()).append("\n");

        if (request.getHttpMethod() != null && !request.getHttpMethod().isBlank()) {
            prompt.append("HTTP Method: ").append(request.getHttpMethod()).append("\n");
        }

        if (request.getRequestBodyExample() != null && !request.getRequestBodyExample().isBlank()) {
            prompt.append("\nRequest Body Example:\n").append(request.getRequestBodyExample()).append("\n");
        }

        if (request.getHeadersJson() != null && !request.getHeadersJson().isBlank()) {
            prompt.append("\nRequest Headers:\n").append(request.getHeadersJson()).append("\n");
        }

        if (request.getAuthType() != null && !request.getAuthType().isBlank()) {
            prompt.append("\nAuth Type: ").append(request.getAuthType()).append("\n");
        }
        if (request.getAuthValue() != null && !request.getAuthValue().isBlank()) {
            prompt.append("Auth Value: ").append(request.getAuthValue()).append("\n");
        }

        if (request.getBaseUrl() != null && !request.getBaseUrl().isBlank()) {
            prompt.append("\nBase URL: ").append(request.getBaseUrl()).append("\n");
        }

        if (request.getAdditionalInstructions() != null && !request.getAdditionalInstructions().isBlank()) {
            prompt.append("\nAdditional Instructions: ").append(request.getAdditionalInstructions()).append("\n");
        }

        if (request.getAuthType() != null && !request.getAuthType().isBlank()) {
            prompt.append("\nPreferred Auth Type: ").append(request.getAuthType()).append("\n");
        }
        if (request.getAuthValue() != null && !request.getAuthValue().isBlank()) {
            prompt.append("Auth Value: ").append(request.getAuthValue()).append("\n");
        }

        prompt.append("""
                
                Please generate test cases covering:
                - Positive tests (valid requests with expected responses)
                - Negative tests (invalid inputs, missing fields, wrong types)
                - Edge cases (empty strings, boundary values, special characters)
                - Authentication/authorization tests if applicable
                - Response validation (status code, headers, body schema)
                - Performance checks (response time assertions)
                """);

        return prompt.toString();
    }

    private String buildSwaggerUserPrompt(PostmanGenerationRequest request) {
        var prompt = new StringBuilder();
        prompt.append("Generate a comprehensive Postman Collection from the following Swagger/OpenAPI specification.\n\n");

        if (request.getBaseUrl() != null && !request.getBaseUrl().isBlank()) {
            prompt.append("Base URL override: ").append(request.getBaseUrl()).append("\n\n");
        }

        prompt.append("Swagger/OpenAPI JSON:\n");
        prompt.append(request.getSwaggerJson()).append("\n");

        if (request.getAdditionalInstructions() != null && !request.getAdditionalInstructions().isBlank()) {
            prompt.append("\nAdditional Instructions: ").append(request.getAdditionalInstructions()).append("\n");
        }

        prompt.append("""
                
                Please generate:
                - A Postman collection with organized folders for each API path/resource
                - Requests for ALL endpoints defined in the spec
                - Pre-request scripts for auth tokens and dynamic data
                - Test scripts with assertions for each request:
                  * Status code validation
                  * Response body schema validation
                  * Response time checks
                  * Content-type header validation
                - Collection variables for base URL, auth tokens, and IDs
                - Chained requests where one response feeds into the next
                - Both positive and negative test cases per endpoint
                """);

        return prompt.toString();
    }

    private String deriveFileNameFromEndpoint(String endpointUrl) {
        if (endpointUrl == null || endpointUrl.isBlank()) return "api_collection.json";
        var name = endpointUrl
                .replaceAll("https?://", "")
                .replaceAll("[^a-zA-Z0-9]", "_")
                .replaceAll("_+", "_")
                .replaceAll("^_|_$", "");
        if (name.length() > 40) name = name.substring(0, 40);
        return name + "_collection.json";
    }

    private String getSystemPromptForFramework(String framework) {
        return switch (framework.toLowerCase()) {
            case "robotframework" -> ROBOT_FRAMEWORK_SYSTEM_PROMPT;
            case "jest"           -> JEST_SYSTEM_PROMPT;
            case "cucumber"       -> CUCUMBER_SYSTEM_PROMPT;
            case "newman"         -> NEWMAN_SYSTEM_PROMPT;
            default -> {
                log.warn("Unknown framework: {}, using default Robot Framework prompt", framework);
                yield ROBOT_FRAMEWORK_SYSTEM_PROMPT;
            }
        };
    }

    private String getScriptSystemPrompt(String framework) {
        return switch (framework.toLowerCase()) {
            case "robotframework" -> ROBOT_SCRIPT_SYSTEM_PROMPT;
            case "jest"           -> JEST_SCRIPT_SYSTEM_PROMPT;
            case "cucumber"       -> CUCUMBER_SCRIPT_SYSTEM_PROMPT;
            case "newman"         -> NEWMAN_SCRIPT_SYSTEM_PROMPT;
            default               -> ROBOT_SCRIPT_SYSTEM_PROMPT;
        };
    }

    private String buildAutomationUserPrompt(AutomationRequest request) {
        var prompt = new StringBuilder();
        prompt.append("Generate automation code for the following test scenarios.\n\n");
        prompt.append("Application URL: ").append(
                request.getApplicationUrl() != null ? request.getApplicationUrl() : "https://example.com"
        ).append("\n");
        prompt.append("Technology: ").append(
                request.getTechnology() != null ? request.getTechnology() : "web"
        ).append("\n\n");

        if (request.getElementLocators() != null && !request.getElementLocators().isEmpty()) {
            prompt.append("Element Locators:\n");
            request.getElementLocators().forEach((key, value) ->
                    prompt.append("  ").append(key).append(": ").append(value).append("\n")
            );
            prompt.append("\n");
        }

        if (request.getScenarios() != null && !request.getScenarios().isEmpty()) {
            prompt.append("Test Scenarios:\n");
            for (int i = 0; i < request.getScenarios().size(); i++) {
                var scenario = request.getScenarios().get(i);
                prompt.append("\n--- Scenario ").append(i + 1).append(" ---\n");
                prompt.append("ID: ").append(scenario.getId()).append("\n");
                prompt.append("Title: ").append(scenario.getTitle()).append("\n");
                prompt.append("Description: ").append(scenario.getDescription()).append("\n");
                prompt.append("Category: ").append(scenario.getCategory()).append("\n");
                prompt.append("Priority: ").append(scenario.getPriority()).append("\n");

                if (scenario.getSteps() != null) {
                    prompt.append("Steps:\n");
                    scenario.getSteps().forEach(step -> prompt.append("  - ").append(step).append("\n"));
                }

                prompt.append("Expected Result: ").append(scenario.getExpectedResult()).append("\n");
            }
        } else {
            prompt.append("Raw Scenario Text:\n")
                    .append(request.getTestScenario())
                    .append("\n");
        }

        prompt.append("""

                Coverage requirement:
                - Include both valid and invalid/negative paths where applicable.
                - For login/auth flows, include invalid username, invalid password, and empty fields.
                - Add assertions for both error messages and successful navigation.
                """);

        if (request.getCustomPrompt() != null && !request.getCustomPrompt().isBlank()) {
            prompt.append("\nCustom Prompt:\n")
                    .append(request.getCustomPrompt())
                    .append("\n");
        }

        return prompt.toString();
    }

    private String buildScriptUserPrompt(ScriptGenerationRequest request) {
        var prompt = new StringBuilder();
        prompt.append("Generate a detailed automation script for the following page.\n\n");
        prompt.append("Page URL: ").append(request.getPageUrl()).append("\n");

        if (request.getPageDescription() != null && !request.getPageDescription().isBlank()) {
            prompt.append("Page Description: ").append(request.getPageDescription()).append("\n");
        }

        if (request.getElements() != null && !request.getElements().isEmpty()) {
            prompt.append("\nPage Elements:\n");
            for (var element : request.getElements()) {
                prompt.append("\n  Element: ").append(element.getName()).append("\n");
                prompt.append("    Type: ").append(element.getType()).append("\n");

                if (element.getDescription() != null) {
                    prompt.append("    Description: ").append(element.getDescription()).append("\n");
                }
                if (element.getXpath() != null) {
                    prompt.append("    XPath: ").append(element.getXpath()).append("\n");
                }
                if (element.getCssSelector() != null) {
                    prompt.append("    CSS Selector: ").append(element.getCssSelector()).append("\n");
                }
                if (element.getId() != null) {
                    prompt.append("    ID: ").append(element.getId()).append("\n");
                }
            }
        }

        prompt.append("""

                Element coverage requirement:
                - Infer additional interactive elements from page URL/description even if not explicitly listed.
                - Cover happy path plus key validation/error paths from user requirements.
                """);

        if (request.getCustomPrompt() != null && !request.getCustomPrompt().isBlank()) {
            prompt.append("\nCustom Prompt:\n")
                    .append(request.getCustomPrompt())
                    .append("\n");
        }

        prompt.append("""
                
                Please include:
                - Complete XPath and CSS selectors for all elements
                - Proper wait strategies (explicit waits, element visibility checks)
                - Comprehensive assertions
                - Error handling and recovery
                - Page Object Model pattern where applicable
                - Comments explaining each section
                """);

        return prompt.toString();
    }

    private String getFileName(String framework) {
        return switch (framework.toLowerCase()) {
            case "robotframework" -> "test_suite.robot";
            case "jest"           -> "test_suite.spec.ts";
            case "cucumber"       -> "test_suite.feature";
            case "newman"         -> "collection.json";
            default               -> "test_suite.txt";
        };
    }

    private String getScriptFileName(String framework, String pageUrl) {
        var pageName = "page";
        if (pageUrl != null) {
            pageName = pageUrl.replaceAll("https?://", "")
                    .replaceAll("[^a-zA-Z0-9]", "_")
                    .replaceAll("_+", "_")
                    .replaceAll("^_|_$", "");
            if (pageName.length() > 30) {
                pageName = pageName.substring(0, 30);
            }
        }

        return switch (framework.toLowerCase()) {
            case "robotframework" -> pageName + "_tests.robot";
            case "jest"           -> pageName + ".spec.ts";
            case "cucumber"       -> pageName + ".feature";
            case "newman"         -> pageName + "_collection.json";
            default               -> pageName + "_tests.txt";
        };
    }

    private String getLanguage(String framework) {
        return switch (framework.toLowerCase()) {
            case "robotframework" -> "robotframework";
            case "jest"           -> "typescript";
            case "cucumber"       -> "gherkin";
            case "newman"         -> "json";
            default               -> "text";
        };
    }

    private List<String> getDependencies(String framework) {
        return switch (framework.toLowerCase()) {
            case "robotframework" -> List.of(
                    "robotframework>=6.0",
                    "robotframework-browser>=17.0.0",
                    "robotframework-assertions>=0.8.0"
            );
            case "jest" -> List.of(
                    "@playwright/test",
                    "jest",
                    "ts-jest",
                    "typescript",
                    "@types/jest"
            );
            case "cucumber" -> List.of(
                    "io.cucumber:cucumber-java:7.14.0",
                    "io.cucumber:cucumber-junit:7.14.0",
                    "org.seleniumhq.selenium:selenium-java:4.15.0",
                    "io.github.bonigarcia:webdrivermanager:5.6.2"
            );
            case "newman" -> List.of(
                    "newman",
                    "newman-reporter-htmlextra"
            );
            default -> List.of("See framework documentation for dependencies");
        };
    }

    private String getSetupInstructions(String framework) {
        return switch (framework.toLowerCase()) {
            case "robotframework" -> """
                    Setup Instructions for Robot Framework with Browser Library:
                    1. Install Python 3.8+ and pip
                    2. Install Robot Framework: pip install robotframework
                    3. Install Browser library: pip install robotframework-browser
                    4. Initialize Browser library: rfbrowser init
                    5. Run tests: robot test_suite.robot
                    6. View report: open report.html""";
            case "jest" -> """
                    Setup Instructions for Jest with Playwright:
                    1. Install Node.js 18+ and npm
                    2. Initialize project: npm init -y
                    3. Install dependencies: npm install --save-dev @playwright/test jest ts-jest typescript @types/jest
                    4. Install browsers: npx playwright install
                    5. Configure tsconfig.json and jest.config.ts
                    6. Run tests: npx jest""";
            case "cucumber" -> """
                    Setup Instructions for Cucumber with Java:
                    1. Install Java 21+ and Maven
                    2. Add Cucumber dependencies to pom.xml
                    3. Create feature files in src/test/resources/features/
                    4. Create step definitions in src/test/java/steps/
                    5. Run tests: mvn test
                    6. View Cucumber reports in target/cucumber-reports/""";
            case "newman" -> """
                    Setup Instructions for Newman (Postman CLI):
                    1. Install Node.js 18+ and npm
                    2. Install Newman: npm install -g newman
                    3. Install HTML reporter: npm install -g newman-reporter-htmlextra
                    4. Run collection: newman run collection.json
                    5. Run with HTML report: newman run collection.json -r htmlextra
                    6. View report in newman/ directory""";
            default -> "Please refer to the framework documentation for setup instructions.";
        };
    }

    /**
     * Strips markdown code fences from the AI response.
     */
    private String cleanCodeResponse(String response) {
        var cleaned = response.trim();

        String[] prefixes = {"```robotframework", "```robot", "```typescript", "```javascript",
                "```gherkin", "```json", "```java", "```python", "```"};

        for (var prefix : prefixes) {
            if (cleaned.startsWith(prefix)) {
                cleaned = cleaned.substring(prefix.length());
                break;
            }
        }

        if (cleaned.endsWith("```")) {
            cleaned = cleaned.substring(0, cleaned.length() - 3);
        }

        return cleaned.trim();
    }

    // ======================== System Prompts ========================

    private static final String ROBOT_FRAMEWORK_SYSTEM_PROMPT = """
            You are an expert Robot Framework test automation engineer. Generate Robot Framework test code \
            using the Browser library (robotframework-browser based on Playwright).
            
            The code MUST include these sections:
            *** Settings ***
              - Library    Browser
              - Any other required libraries
              - Suite Setup and Suite Teardown
            
            *** Variables ***
              - Base URL, timeouts, and other configurable values
            
            *** Test Cases ***
              - One test case per scenario
              - Use [Documentation], [Tags], and [Setup]/[Teardown] as appropriate
            
            *** Keywords ***
              - Reusable keywords for common actions
              - Use Browser library keywords: New Browser, New Page, Click, Fill Text, \
            Get Text, Get Element Count, Wait For Elements State, Take Screenshot, etc.
            
            Return ONLY the Robot Framework code, no markdown fences, no explanations.""";

    private static final String JEST_SYSTEM_PROMPT = """
            You are an expert TypeScript test automation engineer. Generate Jest test code with Playwright.
            
            The code MUST:
            - Use TypeScript with proper type annotations
            - Import from '@playwright/test' or 'playwright'
            - Use describe/it/test blocks with meaningful names
            - Include beforeAll, afterAll, beforeEach, afterEach hooks
            - Use proper Playwright selectors and assertions
            - Include page.goto, page.click, page.fill, page.waitForSelector, expect assertions
            - Handle async/await properly
            - Include error handling and screenshots on failure
            
            Return ONLY the TypeScript code, no markdown fences, no explanations.""";

    private static final String CUCUMBER_SYSTEM_PROMPT = """
            You are an expert BDD test automation engineer. Generate Cucumber feature files and Java step definitions.
            
            Generate TWO sections clearly separated:
            
            SECTION 1 - Feature File (.feature):
            - Use Gherkin syntax with Feature, Scenario, Given/When/Then/And
            - Include Background for common setup steps
            - Use Scenario Outline with Examples for data-driven tests
            - Add @tags for categorization
            
            SECTION 2 - Step Definitions (Java):
            - Use Selenium WebDriver with explicit waits
            - Implement Page Object Model pattern
            - Include WebDriverManager for driver setup
            - Use @Given, @When, @Then, @And annotations
            - Include proper assertions using JUnit or AssertJ
            
            Return ONLY the code, no markdown fences.""";

    private static final String NEWMAN_SYSTEM_PROMPT = """
            You are an expert API test automation engineer. Generate a Postman Collection JSON for Newman.
            
            The JSON MUST:
            - Follow Postman Collection v2.1 schema
            - Include collection info with name and description
            - Define collection-level variables
            - Create organized folders for test groups
            - Include pre-request scripts for setup (auth tokens, timestamps, etc.)
            - Include test scripts with pm.test() assertions
            - Use pm.expect() for response validation
            - Check status codes, response times, and body content
            - Use environment variables with {{variable}} syntax
            
            Return ONLY the JSON, no markdown fences, no explanations.""";

    private static final String ROBOT_SCRIPT_SYSTEM_PROMPT = """
            You are an expert Robot Framework test automation engineer specializing in detailed page automation.
            
            Generate a complete Robot Framework test suite using the Browser library with:
            - Page Object pattern using keywords
            - Multiple locator strategies (XPath, CSS, ID) for each element
            - Explicit wait strategies using Wait For Elements State
            - Comprehensive assertions (text, visibility, enabled state, count)
            - Error handling with Run Keyword And Continue On Failure
            - Screenshot capture on failures
            - Data-driven test cases using template keywords
            - Proper documentation for each keyword and test case
            
            Return ONLY the Robot Framework code.""";

    private static final String JEST_SCRIPT_SYSTEM_PROMPT = """
            You are an expert TypeScript automation engineer specializing in detailed page automation.
            
            Generate a complete Playwright test script with:
            - Page Object Model class with all element locators
            - Multiple locator strategies (XPath, CSS, data-testid, role-based)
            - Explicit wait strategies (waitForSelector, waitForLoadState, waitForResponse)
            - Comprehensive assertions (toBeVisible, toHaveText, toHaveAttribute, toHaveCount)
            - Error handling with try/catch blocks
            - Screenshot and trace capture on failures
            - Parameterized tests where applicable
            - Proper TypeScript types and interfaces
            
            Return ONLY the TypeScript code.""";

    private static final String CUCUMBER_SCRIPT_SYSTEM_PROMPT = """
            You are an expert BDD automation engineer specializing in detailed page automation.
            
            Generate complete Cucumber feature file and Java step definitions with:
            - Detailed Gherkin scenarios covering all page elements
            - Page Object Model class in Java with all locators
            - Multiple locator strategies (XPath, CSS, ID, Name)
            - Explicit waits using WebDriverWait and ExpectedConditions
            - Comprehensive assertions using AssertJ
            - Screenshot capture on failure using @After hook
            - Data-driven scenarios using Scenario Outline
            
            Return ONLY the code.""";

    private static final String NEWMAN_SCRIPT_SYSTEM_PROMPT = """
            You are an expert API test automation engineer specializing in detailed API testing.
            
            Generate a complete Postman Collection JSON for Newman with:
            - Comprehensive request definitions with headers, body, and auth
            - Pre-request scripts for dynamic data generation
            - Detailed test scripts with multiple assertions per request
            - Response schema validation
            - Chained requests using variables from previous responses
            - Error handling and retry logic in scripts
            - Collection-level and folder-level scripts
            
            Return ONLY the JSON.""";

    private static final String POSTMAN_ENDPOINT_SYSTEM_PROMPT = """
            You are an expert API test automation engineer. Generate a Postman Collection v2.1 JSON \
            for testing a specific API endpoint.
            
            The collection MUST:
            - Follow Postman Collection v2.1 schema exactly
            - Include collection info with name, description, and schema URL
            - Define collection-level variables (baseUrl, authToken, etc.)
            - Create organized folders: Positive Tests, Negative Tests, Edge Cases
            - Each request MUST include:
              * Meaningful name and description
              * Correct HTTP method, URL, headers, and body
              * Pre-request scripts where needed (timestamps, tokens, dynamic data)
              * Test scripts with pm.test() blocks containing:
                - pm.response.to.have.status() checks
                - pm.expect() for response body validation
                - Response time assertions (pm.expect(pm.response.responseTime).to.be.below())
                - Content-Type header checks
                - JSON schema validation where applicable
            - Use {{variable}} syntax for environment/collection variables
            - Include at least: happy path, missing required fields, invalid data types, \
            empty body, wrong auth, boundary values
            
            Return ONLY valid JSON. No markdown fences, no explanations.""";

    private static final String POSTMAN_SWAGGER_SYSTEM_PROMPT = """
            You are an expert API test automation engineer. Generate a comprehensive Postman Collection v2.1 JSON \
            from a Swagger/OpenAPI specification.
            
            The collection MUST:
            - Follow Postman Collection v2.1 schema exactly
            - Include collection info with name derived from the API title, description, and schema URL
            - Define collection-level variables (baseUrl from servers/host, authToken, common IDs)
            - Create a folder for each API resource/tag (e.g., Users, Products, Orders)
            - Generate requests for EVERY endpoint in the spec:
              * Use the correct HTTP method, path, and parameters
              * Include path parameters, query parameters, and request bodies from the schema
              * Generate realistic sample data based on field types and constraints
            - Each request MUST include:
              * Pre-request scripts for auth tokens and dynamic data
              * Test scripts with comprehensive assertions:
                - Status code checks for success (200/201) and expected errors (400/401/404)
                - Response body validation against the schema's response definitions
                - Required field presence checks
                - Data type validation
                - Response time assertions
            - Chain requests: use pm.collectionVariables.set() to save IDs from POST responses \
            and use them in subsequent GET/PUT/DELETE requests
            - Include both positive and negative test cases per endpoint
            - Use {{variable}} syntax throughout
            
            Return ONLY valid JSON. No markdown fences, no explanations.""";
}
