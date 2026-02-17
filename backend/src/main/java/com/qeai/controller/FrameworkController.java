package com.qeai.controller;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/frameworks")
@CrossOrigin(origins = "http://localhost:4200")
@Slf4j
public class FrameworkController {

    /**
     * Returns list of supported automation frameworks with metadata.
     * GET /api/frameworks
     */
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getSupportedFrameworks() {
        log.info("Fetching supported frameworks list");

        var frameworks = List.of(
                createFramework(
                        "robotframework",
                        "Robot Framework",
                        "Keyword-driven test automation framework using Browser library (Playwright)",
                        "robotframework",
                        List.of("web", "api", "mobile"),
                        List.of("robotframework>=6.0", "robotframework-browser>=17.0.0"),
                        "https://robotframework.org/",
                        true
                ),
                createFramework(
                        "jest",
                        "Jest + Playwright",
                        "JavaScript/TypeScript testing framework with Playwright for browser automation",
                        "typescript",
                        List.of("web", "api"),
                        List.of("@playwright/test", "jest", "ts-jest", "typescript"),
                        "https://jestjs.io/",
                        true
                ),
                createFramework(
                        "cucumber",
                        "Cucumber BDD",
                        "Behavior-Driven Development framework with Gherkin syntax and Java step definitions",
                        "gherkin",
                        List.of("web", "api", "mobile"),
                        List.of("io.cucumber:cucumber-java", "io.cucumber:cucumber-junit", "selenium-java"),
                        "https://cucumber.io/",
                        true
                ),
                createFramework(
                        "newman",
                        "Newman (Postman CLI)",
                        "Command-line runner for Postman collections, ideal for API test automation",
                        "json",
                        List.of("api"),
                        List.of("newman", "newman-reporter-htmlextra"),
                        "https://learning.postman.com/docs/running-collections/using-newman-cli/",
                        true
                )
        );

        log.info("Returning {} supported frameworks", frameworks.size());
        return ResponseEntity.ok(frameworks);
    }

    /**
     * Returns a starter template for the given framework.
     * GET /api/frameworks/{name}/template
     */
    @GetMapping("/{name}/template")
    public ResponseEntity<Map<String, Object>> getFrameworkTemplate(@PathVariable String name) {
        log.info("Fetching template for framework: {}", name);

        record TemplateInfo(String framework, String fileName, String language, String template, String description) {}

        var templateInfo = switch (name.toLowerCase()) {
            case "robotframework" -> new TemplateInfo(
                    "robotframework", "test_template.robot", "robotframework",
                    getRobotFrameworkTemplate(), "Robot Framework test template with Browser library");
            case "jest" -> new TemplateInfo(
                    "jest", "test_template.spec.ts", "typescript",
                    getJestTemplate(), "Jest + Playwright test template");
            case "cucumber" -> new TemplateInfo(
                    "cucumber", "test_template.feature", "gherkin",
                    getCucumberTemplate(), "Cucumber BDD feature file template");
            case "newman" -> new TemplateInfo(
                    "newman", "collection_template.json", "json",
                    getNewmanTemplate(), "Postman/Newman collection template");
            default -> {
                log.warn("Unknown framework requested: {}", name);
                yield null;
            }
        };

        if (templateInfo == null) {
            return ResponseEntity.notFound().build();
        }

        var template = new LinkedHashMap<String, Object>();
        template.put("framework", templateInfo.framework());
        template.put("fileName", templateInfo.fileName());
        template.put("language", templateInfo.language());
        template.put("template", templateInfo.template());
        template.put("description", templateInfo.description());

        log.info("Returning template for framework: {}", name);
        return ResponseEntity.ok(template);
    }

    private Map<String, Object> createFramework(String id, String name, String description,
                                                  String language, List<String> supportedTechnologies,
                                                  List<String> dependencies, String documentationUrl,
                                                  boolean active) {
        return Map.of(
                "id", id,
                "name", name,
                "description", description,
                "language", language,
                "supportedTechnologies", supportedTechnologies,
                "dependencies", dependencies,
                "documentationUrl", documentationUrl,
                "active", active
        );
    }

    private String getRobotFrameworkTemplate() {
        return """
                *** Settings ***
                Library    Browser
                Library    Collections
                Library    String
                
                Suite Setup       Open Application
                Suite Teardown    Close Browser    ALL
                Test Teardown     Take Screenshot On Failure
                
                *** Variables ***
                ${BASE_URL}        https://example.com
                ${BROWSER}         chromium
                ${TIMEOUT}         30s
                
                *** Test Cases ***
                Verify Home Page Loads Successfully
                    [Documentation]    Verify the home page loads and displays expected elements
                    [Tags]    smoke    homepage
                    Go To    ${BASE_URL}
                    Wait For Elements State    h1    visible    timeout=${TIMEOUT}
                    Get Title    ==    Expected Page Title
                
                *** Keywords ***
                Open Application
                    New Browser    ${BROWSER}    headless=true
                    New Page    ${BASE_URL}
                
                Take Screenshot On Failure
                    Run Keyword If Test Failed    Take Screenshot
                """;
    }

    private String getJestTemplate() {
        return """
                import { test, expect, Page, Browser, chromium } from '@playwright/test';
                
                const BASE_URL = 'https://example.com';
                
                let browser: Browser;
                let page: Page;
                
                test.beforeAll(async () => {
                  browser = await chromium.launch({ headless: true });
                });
                
                test.afterAll(async () => {
                  await browser.close();
                });
                
                test.beforeEach(async () => {
                  const context = await browser.newContext();
                  page = await context.newPage();
                });
                
                test.afterEach(async () => {
                  await page.close();
                });
                
                test.describe('Home Page Tests', () => {
                  test('should load the home page successfully', async () => {
                    await page.goto(BASE_URL);
                    await expect(page).toHaveTitle(/Expected Title/);
                    await expect(page.locator('h1')).toBeVisible();
                  });
                });
                """;
    }

    private String getCucumberTemplate() {
        return """
                @smoke
                Feature: Home Page Verification
                  As a user
                  I want to access the home page
                  So that I can verify it loads correctly
                
                  Background:
                    Given the application is running
                    And the user navigates to the home page
                
                  Scenario: Verify home page loads successfully
                    Then the page title should be "Expected Title"
                    And the main heading should be visible
                    And the navigation menu should contain the following items:
                      | menuItem    |
                      | Home        |
                      | About       |
                      | Contact     |
                
                  Scenario Outline: Verify navigation links
                    When the user clicks on the "<link>" link
                    Then the user should be redirected to "<url>"
                
                    Examples:
                      | link    | url              |
                      | Home    | /home            |
                      | About   | /about           |
                      | Contact | /contact         |
                """;
    }

    private String getNewmanTemplate() {
        return """
                {
                  "info": {
                    "name": "API Test Collection",
                    "description": "Automated API test collection for Newman",
                    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
                  },
                  "variable": [
                    {
                      "key": "baseUrl",
                      "value": "https://api.example.com",
                      "type": "string"
                    },
                    {
                      "key": "authToken",
                      "value": "",
                      "type": "string"
                    }
                  ],
                  "item": [
                    {
                      "name": "Health Check",
                      "request": {
                        "method": "GET",
                        "header": [],
                        "url": {
                          "raw": "{{baseUrl}}/health",
                          "host": ["{{baseUrl}}"],
                          "path": ["health"]
                        }
                      },
                      "event": [
                        {
                          "listen": "test",
                          "script": {
                            "exec": [
                              "pm.test('Status code is 200', function () {",
                              "    pm.response.to.have.status(200);",
                              "});",
                              "pm.test('Response time is less than 500ms', function () {",
                              "    pm.expect(pm.response.responseTime).to.be.below(500);",
                              "});"
                            ],
                            "type": "text/javascript"
                          }
                        }
                      ]
                    }
                  ]
                }
                """;
    }
}
