package com.qeai.controller;

import com.qeai.model.*;
import com.qeai.service.AutomationService;
import com.qeai.service.FlowchartService;
import com.qeai.service.TestGenerationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:4200")
@Slf4j
@RequiredArgsConstructor
public class TestController {

    private final TestGenerationService testGenerationService;
    private final AutomationService automationService;
    private final FlowchartService flowchartService;

    /**
     * Health check endpoint.
     * GET /api/health
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> healthCheck() {
        log.info("Health check requested");

        Map<String, Object> health = new LinkedHashMap<>();
        health.put("status", "UP");
        health.put("service", "QE AI Tool Backend");
        health.put("timestamp", LocalDateTime.now().toString());
        health.put("version", "1.0.0");

        return ResponseEntity.ok(health);
    }

    /**
     * Generate test scenarios from requirements.
     * POST /api/tests/generate
     */
    @PostMapping("/tests/generate")
    public ResponseEntity<TestGenerationResponse> generateTests(
            @Valid @RequestBody TestGenerationRequest request) {
        log.info("Received test generation request for application: {}", request.getApplicationName());

        TestGenerationResponse response = testGenerationService.generateTests(request);

        log.info("Returning {} test scenarios", response.getScenarios().size());
        return ResponseEntity.ok(response);
    }

    /**
     * Re-categorize existing test scenarios.
     * POST /api/tests/categorize
     */
    @PostMapping("/tests/categorize")
    public ResponseEntity<TestGenerationResponse> categorizeTests(
            @Valid @RequestBody List<TestScenario> scenarios) {
        log.info("Received categorization request for {} scenarios", scenarios.size());

        TestGenerationResponse response = testGenerationService.categorizeTests(scenarios);

        log.info("Re-categorized {} scenarios", scenarios.size());
        return ResponseEntity.ok(response);
    }

    /**
     * Generate automation code for test scenarios.
     * POST /api/automation/generate
     */
    @PostMapping("/automation/generate")
    public ResponseEntity<AutomationResponse> generateAutomation(
            @Valid @RequestBody AutomationRequest request) {
        log.info("Received automation generation request for framework: {}", request.getFramework());

        AutomationResponse response = automationService.generateAutomation(request);

        log.info("Returning automation code for framework: {}, file: {}",
                response.getFramework(), response.getFileName());
        return ResponseEntity.ok(response);
    }

    /**
     * Generate detailed automation scripts with locators.
     * POST /api/automation/script
     */
    @PostMapping("/automation/script")
    public ResponseEntity<AutomationResponse> generateScript(
            @Valid @RequestBody ScriptGenerationRequest request) {
        log.info("Received script generation request for page: {}, framework: {}",
                request.getPageUrl(), request.getFramework());

        AutomationResponse response = automationService.generateScript(request);

        log.info("Returning script for page: {}, file: {}",
                request.getPageUrl(), response.getFileName());
        return ResponseEntity.ok(response);
    }

    /**
     * Generate Postman collection from an API endpoint or Swagger/OpenAPI spec.
     * POST /api/automation/postman
     */
    @PostMapping("/automation/postman")
    public ResponseEntity<AutomationResponse> generatePostmanCollection(
            @Valid @RequestBody PostmanGenerationRequest request) {
        log.info("Received Postman generation request, inputType: {}", request.getInputType());

        AutomationResponse response = automationService.generatePostmanCollection(request);

        log.info("Returning Postman collection, file: {}", response.getFileName());
        return ResponseEntity.ok(response);
    }

    /**
     * Generate coverage flowchart in Mermaid.js format.
     * POST /api/coverage/flowchart
     */
    @PostMapping("/coverage/flowchart")
    public ResponseEntity<FlowchartResponse> generateFlowchart(
            @Valid @RequestBody FlowchartRequest request) {
        log.info("Received flowchart request for application: {}, scenarios: {}",
                request.getApplicationName(), request.getScenarios().size());

        FlowchartResponse response = flowchartService.generateFlowchart(request);

        log.info("Returning flowchart with overall coverage: {}%", response.getOverallCoverage());
        return ResponseEntity.ok(response);
    }
}
