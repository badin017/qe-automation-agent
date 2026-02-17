# QE AI Tool - Codebase Analysis

## Overview
**QE AI Tool** is an AI-powered Quality Engineering platform that helps QE engineers generate test scenarios, categorize tests, create automation scripts, and visualize coverage using natural language requirements.

## Statistics
- **Total Source Files**: 53 files (excluding node_modules)
- **Backend (Java)**: 17 files, ~1,655 lines of code
- **Frontend (TypeScript/Angular)**: 31 component files, ~2,671 lines of code
- **Total Code**: ~4,326 lines

## Technology Stack

### Frontend (Angular 16)
```
Angular 16.0.0
├── @angular/material 16.0.0    # UI components
├── @angular/cdk 16.0.0          # Component dev kit
├── mermaid 10.0.0               # Flowchart visualization
├── ngx-highlightjs 10.0.0       # Code syntax highlighting
├── highlight.js 11.0.0          # Language syntax support
└── rxjs 7.8.0                   # Reactive programming
```

### Backend (Spring Boot 2.7)
```
Spring Boot 2.7.18 (Java 11)
├── spring-boot-starter-web      # REST API
├── spring-boot-starter-validation # Bean validation
├── lombok                       # Boilerplate reduction
├── okhttp3 4.12.0              # HTTP client for AI APIs
└── jackson-databind            # JSON processing
```

### AI Provider
- **Anthropic Claude Sonnet 4** (claude-sonnet-4-20250514)
- API: https://api.anthropic.com/v1/messages
- Configured via environment variable: `ANTHROPIC_API_KEY`

## Architecture

### Backend Structure
```
backend/src/main/java/com/qeai/
├── QeAiToolApplication.java           # Spring Boot entry point
├── config/
│   ├── AnthropicConfig.java           # Anthropic API configuration
│   └── CorsConfig.java                # CORS for localhost:4200
├── controller/
│   ├── TestController.java            # Main REST endpoints
│   └── FrameworkController.java       # Framework metadata endpoints
├── service/
│   ├── AnthropicService.java          # Anthropic API client
│   ├── TestGenerationService.java     # Test scenario generation
│   ├── AutomationService.java         # Automation code generation
│   └── FlowchartService.java          # Coverage flowchart generation
└── model/
    ├── TestScenario.java              # Core test model
    ├── TestGenerationRequest/Response.java
    ├── AutomationRequest/Response.java
    ├── ScriptGenerationRequest.java
    └── FlowchartRequest/Response.java
```

### Frontend Structure
```
frontend/src/app/
├── app.component.ts                   # Root component
├── app.routes.ts                      # Route configuration (7 routes)
├── components/
│   ├── dashboard/                     # Landing page with stats
│   ├── test-generator/                # AI test scenario generator
│   ├── test-categorization/           # Kanban board for test organization
│   ├── automation-generator/          # Framework code generator
│   ├── script-generator/              # Detailed script with XPaths
│   ├── coverage-flowchart/            # Mermaid.js coverage visualization
│   ├── sidebar/                       # Navigation sidebar
│   └── settings/                      # API key & preferences
├── services/
│   ├── api.service.ts                 # Backend HTTP client
│   └── theme.service.ts               # Dark/light theme management
└── models/
    └── test-scenario.model.ts         # TypeScript interfaces
```

## Key Features

### 1. Test Scenario Generator (`/test-generator`)
**Purpose**: Convert requirements into structured test scenarios

**Flow**:
```
User Input (Requirements) 
    → TestGenerationService.generateTests()
    → AnthropicService.callAnthropic()
    → Claude generates JSON with test scenarios
    → Auto-categorize into 5 types
    → Display with filters, export CSV/JSON
```

**AI Prompt Strategy**:
- System prompt defines JSON schema for test scenarios
- Instructs AI to generate smoke, functional, regression, performance, sanity tests
- Each scenario includes: ID, title, description, steps, expected result, priority, tags

**UI Features**:
- Two-column layout (input form | results)
- Category filter chips with counts
- Priority badges (High/Medium/Low)
- Expandable test steps
- Export to CSV or JSON
- Copy individual scenarios

### 2. Test Categorization (`/test-categorization`)
**Purpose**: Organize and visualize test scenarios by category

**Views**:
1. **Board View** (Kanban): 5 columns for each test category, drag-to-move feel
2. **Table View**: Sortable Material table with all test details
3. **Statistics View**: Pie chart, bar charts, priority distribution, coverage gaps

**Categories**:
- **Smoke** (green #10b981): Critical path, quick validation
- **Functional** (indigo #6366f1): Feature-specific tests
- **Regression** (amber #f59e0b): Prevent breaking changes
- **Performance** (red #ef4444): Load, response time tests
- **Sanity** (purple #8b5cf6): Post-deployment checks

### 3. Automation Code Generator (`/automation-generator`)
**Purpose**: Generate automation test code for multiple frameworks

**Supported Frameworks**:

| Framework | Language | Use Case | Library |
|-----------|----------|----------|---------|
| **Robot Framework** | Robot | Web/API/Mobile | robotframework-browser (Playwright) |
| **Jest** | TypeScript | Web/API | Playwright |
| **Cucumber** | Gherkin + Java | BDD Web/API/Mobile | Selenium + WebDriver |
| **Newman** | JSON | API Testing | Postman Collections |

**Generation Process**:
```
User selects framework + provides scenarios
    → AutomationService.generateAutomation()
    → Framework-specific system prompt
    → Claude generates complete test code
    → Returns: code, dependencies, setup instructions
```

**Framework-Specific Prompts**:
- **Robot Framework**: Generates `*** Settings ***`, `*** Variables ***`, `*** Test Cases ***`, `*** Keywords ***` sections with Browser library
- **Jest**: TypeScript with Playwright, describe/it blocks, async/await, page objects
- **Cucumber**: Gherkin feature files + Java step definitions with Selenium
- **Newman**: Postman Collection v2.1 JSON with pre-request scripts and test assertions

### 4. Script Generator (`/script-generator`)
**Purpose**: Generate detailed automation scripts with element locators

**Workflow**:
1. User defines page URL and description
2. Add page elements (button, input, link, dropdown, etc.)
3. For each element, specify:
   - Name
   - Type
   - XPath locator
   - CSS selector
   - ID attribute
4. Auto-suggest feature generates XPath/CSS based on element type
5. AI generates comprehensive script with:
   - Page Object Model pattern
   - Multiple locator strategies
   - Explicit wait strategies
   - Assertions and error handling

**Sample Page Feature**: Loads pre-configured login page with username, password, submit button

### 5. Coverage Flowchart (`/coverage-flowchart`)
**Purpose**: Visualize test automation coverage using Mermaid.js

**Visualizations**:
1. **Flowchart**: Hierarchical diagram showing application → categories → test scenarios
2. **Coverage**: Module-level coverage percentages with progress bars
3. **Distribution**: Test type distribution (pie chart, bar chart)

**Coverage Calculation**:
- Each of 5 categories contributes 20% to overall coverage
- Module-level tracking
- Identifies coverage gaps
- Provides recommendations

**Mermaid.js Integration**:
- Generates `graph TD` (top-down) flowcharts
- Color-coded nodes by category
- Different shapes for different levels (stadium, rounded rectangle, rectangle, hexagon)

### 6. Dashboard (`/dashboard`)
**Purpose**: Landing page with overview and quick actions

**Sections**:
- **Welcome header**: Time-based greeting (morning/afternoon/evening)
- **Stats cards**: Total scenarios, automation scripts, coverage %, frameworks (4)
- **Quick actions**: 5 feature cards with routing
- **Getting started**: 3-step guide

### 7. Settings (`/settings`)
**Purpose**: Configure API keys and preferences

**Configuration**:
- Anthropic API Key (masked input with visibility toggle)
- API URL (default: https://api.anthropic.com/v1/messages)
- AI Model selector (claude-sonnet-4, etc.)
- Theme toggle (dark/light)
- Default framework preference
- Connection test button

## API Endpoints

### Test Generation
- **POST** `/api/tests/generate`
  - Body: `{ requirements, applicationName, moduleName, additionalContext }`
  - Returns: `{ scenarios[], summary, categorizedTests }`
  
- **POST** `/api/tests/categorize`
  - Body: `TestScenario[]`
  - Returns: Re-categorized scenarios with summary

### Automation Generation
- **POST** `/api/automation/generate`
  - Body: `{ framework, scenarios[], applicationUrl, technology, elementLocators }`
  - Returns: `{ framework, code, fileName, language, dependencies[], setupInstructions }`

- **POST** `/api/automation/script`
  - Body: `{ pageUrl, pageDescription, framework, elements[] }`
  - Returns: Detailed script with locators

### Coverage & Metadata
- **POST** `/api/coverage/flowchart`
  - Body: `{ scenarios[], applicationName }`
  - Returns: `{ mermaidCode, coverageSummary, overallCoverage }`

- **GET** `/api/frameworks`
  - Returns: List of 4 supported frameworks with metadata

- **GET** `/api/frameworks/{name}/template`
  - Returns: Starter template for the framework

- **GET** `/api/health`
  - Returns: `{ status, service, timestamp, version }`

## Design System

### Color Palette (Dark Theme)
```scss
--bg-primary: #0f1117      // Main background
--bg-secondary: #1a1d28    // Sidebar, cards
--bg-card: #242836         // Card backgrounds
--bg-tertiary: #2a2e3f     // Hover states

--accent-primary: #6366f1  // Indigo (primary actions)
--accent-secondary: #818cf8 // Light indigo

--text-primary: #e2e8f0    // Main text
--text-secondary: #94a3b8  // Secondary text
--text-muted: #475569      // Disabled/placeholder

// Category colors
--smoke: #10b981           // Green
--functional: #6366f1      // Indigo
--regression: #f59e0b      // Amber
--performance: #ef4444     // Red
--sanity: #8b5cf6          // Purple
```

### Component Patterns
- **Standalone components** (no NgModule)
- **Lazy loading** for all routes
- **Material Design** components throughout
- **Responsive grid** layouts (4→2→1 columns)
- **Smooth animations** (fadeIn, slideUp, cardEntry)
- **Dark theme first** with light theme support

### Code Highlighting
- Supports: Java, Python, JavaScript, TypeScript, XML, JSON, Bash, YAML, C#, Gherkin, Robot Framework
- Uses `highlight.js` with `ngx-highlightjs`
- Code editor-style display (#0d1117 background, monospace)

## Data Flow

### Test Generation Flow
```
1. User enters requirements in TestGeneratorComponent
2. Component calls ApiService.generateTests()
3. ApiService → HTTP POST → TestController.generateTests()
4. TestGenerationService builds prompt from requirements
5. AnthropicService calls Claude API with system + user prompts
6. Claude returns JSON with test scenarios
7. Service parses JSON, categorizes tests
8. Response flows back: Controller → ApiService → Component
9. Component displays scenarios with filtering and export options
```

### Automation Generation Flow
```
1. User selects framework (Robot/Jest/Cucumber/Newman)
2. Pastes or describes test scenarios
3. Component calls ApiService.generateAutomation()
4. AutomationService selects framework-specific system prompt
5. AnthropicService calls Claude with prompt
6. Claude generates framework-specific code
7. Service cleans markdown fences, adds metadata
8. Component displays code with syntax highlighting
9. User can copy or download with correct file extension
```

## AI Integration

### Anthropic Claude API
**Endpoint**: `https://api.anthropic.com/v1/messages`
**Model**: `claude-sonnet-4-20250514`
**API Version**: `2023-06-01`

**Request Format**:
```json
{
  "model": "claude-sonnet-4-20250514",
  "max_tokens": 4096,
  "system": "You are an expert QA engineer...",
  "messages": [
    { "role": "user", "content": "Requirements: ..." }
  ]
}
```

**Response Format**:
```json
{
  "content": [
    { "type": "text", "text": "Generated content..." }
  ]
}
```

### System Prompts

Each feature has specialized system prompts:

1. **Test Generation**: Instructs Claude to return JSON with test scenarios, categories, priorities, steps
2. **Robot Framework**: Generates code with `*** Settings ***`, `*** Test Cases ***`, `*** Keywords ***` sections
3. **Jest/Playwright**: TypeScript with proper async/await, page objects, assertions
4. **Cucumber**: Gherkin features + Java step definitions with Selenium
5. **Newman**: Postman Collection v2.1 JSON with pre-request scripts
6. **Flowchart**: Mermaid.js graph TD with color-coded nodes

### Prompt Engineering Strategies
- Clear output format specification (JSON schema, code structure)
- Role-based prompts ("You are an expert QA engineer...")
- Explicit instructions for sections, syntax, best practices
- Request "ONLY code, no markdown fences, no explanations"
- Markdown fence cleaning in post-processing

## Key Components Analysis

### Backend Services

#### AnthropicService
- **Purpose**: HTTP client for Anthropic Claude API
- **Features**:
  - OkHttp-based with 120s timeout
  - Proper header management (x-api-key, anthropic-version)
  - JSON request building with system + user messages
  - Response parsing (extracts text from content array)
  - Error handling with detailed logging

#### TestGenerationService
- **Purpose**: Generate test scenarios from requirements
- **Features**:
  - Builds user prompt from requirements + context
  - Calls Anthropic with specialized QA system prompt
  - Parses JSON response into TestScenario objects
  - Auto-categorizes into 5 test types
  - Fallback response on parsing errors
  - Re-categorization capability

#### AutomationService
- **Purpose**: Generate automation code for 4 frameworks
- **Features**:
  - Framework-specific system prompts (4 different prompts)
  - Switch expressions for framework selection
  - Builds detailed user prompts with scenarios, locators, URLs
  - Cleans markdown code fences from responses
  - Returns code + dependencies + setup instructions
  - Separate script generation with XPath/CSS focus

#### FlowchartService
- **Purpose**: Generate Mermaid.js coverage flowcharts
- **Features**:
  - Groups scenarios by category
  - Builds prompt with category breakdown
  - Calculates coverage summary (count per category)
  - Calculates overall coverage (20% per category)
  - Cleans mermaid markdown fences

### Frontend Components

#### DashboardComponent
- Stats cards with animated counters
- Quick action cards routing to features
- Getting started timeline
- Recent activity mock data

#### TestGeneratorComponent
- Two-column layout (form | results)
- Form: application name, module, requirements, context
- Results: summary, category filter chips, scenario cards
- Export: CSV and JSON formats
- Copy to clipboard functionality

#### TestCategorizationComponent
- Three view modes: Board (Kanban), Table, Statistics
- JSON input parsing (supports multiple formats)
- Drag-to-recategorize via dropdown menus
- Statistics with donut chart, bar charts
- Priority distribution analysis
- Coverage gap identification

#### AutomationGeneratorComponent
- Framework selector (4 large cards)
- Configuration: URL, technology (web/api/mobile), scenarios
- Code display with VS Code-style editor
- Tabs: Code | Setup Instructions | Dependencies
- Download with correct file extension
- Template loading feature

#### ScriptGeneratorComponent
- Page element management (add/edit/remove)
- Element properties: name, type, xpath, cssSelector, id
- Auto-suggest locators based on element type
- Sample page loading (login page demo)
- Framework-specific script generation
- Detailed scripts with Page Object Model

#### CoverageFlowchartComponent
- Mermaid.js integration for flowchart rendering
- Three chart types: Flowchart, Coverage, Distribution
- Module coverage table with progress bars
- Circular progress indicator (CSS-only)
- Coverage recommendations based on percentages
- SVG/PNG export capabilities

#### SidebarComponent
- 260px fixed width
- Logo with psychology icon
- 6 main navigation items + settings
- Active route highlighting with accent color
- Theme toggle button
- Version info at bottom
- Staggered entry animations

#### SettingsComponent
- API key management (masked input)
- API URL configuration
- AI model selector
- Theme toggle (dark/light)
- Default framework preference
- Connection test with status indicator
- LocalStorage persistence

### Services

#### ApiService
- **Purpose**: HTTP client for backend REST API
- **Methods**:
  - `generateTests(request)` → TestGenerationResponse
  - `generateAutomation(request)` → AutomationResponse
  - `generateScript(request)` → AutomationResponse
  - `generateFlowchart(request)` → FlowchartResponse
  - `getFrameworks()` → FrameworkInfo[]
  - `getFrameworkTemplate(name)` → Template
  - `healthCheck()` → Status
- **Features**:
  - Retry logic on failures
  - Detailed error messages
  - Environment-based API URL

#### ThemeService
- **Purpose**: Manage dark/light theme
- **Features**:
  - Signal-based reactive state
  - LocalStorage persistence
  - OS preference detection
  - CSS class toggling on document body

## Java 21 Features Used

The backend leverages modern Java 21 features:

### Text Blocks (`"""..."""`)
All long string constants use text blocks for readability:
- System prompts for AI (5+ prompts)
- Setup instructions (4 frameworks)
- Framework templates (4 templates)

**Before (Java 11)**:
```java
"Line 1\n" + "Line 2\n" + "Line 3"
```

**After (Java 21)**:
```java
"""
Line 1
Line 2
Line 3"""
```

### Switch Expressions
All switch statements converted to expressions:

**Before**:
```java
switch (framework) {
    case "robotframework":
        return "test.robot";
    case "jest":
        return "test.spec.ts";
    default:
        return "test.txt";
}
```

**After**:
```java
return switch (framework) {
    case "robotframework" -> "test.robot";
    case "jest" -> "test.spec.ts";
    default -> "test.txt";
};
```

### Local Variable Type Inference (`var`)
Used throughout for cleaner code:
```java
var response = AutomationResponse.builder()...
var scenarios = request.getScenarios();
var cleaned = response.trim();
```

### `List.of()` Immutable Lists
Replaced `Arrays.asList()`:
```java
List.of("smoke", "functional", "regression", "performance", "sanity")
```

### String Templates (`.formatted()`)
```java
"Generated %d scenarios".formatted(count)
"HTTP %d: %s".formatted(code, message)
```

### Local Records
Used in `FrameworkController` for intermediate data:
```java
record TemplateInfo(String framework, String fileName, 
                    String language, String template, String description) {}
```

## Styling Architecture

### Global Theme (`styles.scss`)
- **CSS Custom Properties** for theming
- **Component classes**: `.card`, `.btn`, `.input`, `.badge`
- **Utility classes**: spacing, text, layout
- **Animations**: fadeIn, slideUp, slideDown, scaleIn, shimmer, pulse, spin
- **Material overrides**: dialogs, form fields, tabs, tooltips, menus

### Component-Specific Styles
Each component has dedicated SCSS:
- Category-specific border colors
- Priority badge colors
- Hover effects and transitions
- Responsive breakpoints
- Loading overlays
- Code editor styling

### Responsive Design
```scss
// Desktop first
@media (max-width: 1400px) { /* Large tablets */ }
@media (max-width: 1200px) { /* Tablets */ }
@media (max-width: 768px)  { /* Mobile */ }
```

## Configuration

### Backend Configuration (`application.properties`)
```properties
server.port=8080
anthropic.api.key=${ANTHROPIC_API_KEY:sk-placeholder}
anthropic.api.url=https://api.anthropic.com/v1/messages
anthropic.model=claude-sonnet-4-20250514
anthropic.version=2023-06-01
spring.jackson.serialization.indent-output=true
```

### Frontend Configuration (`environment.ts`)
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api'
};
```

### CORS Configuration
Allows `localhost:4200` with all methods and headers for local development.

## Error Handling

### Backend
- Try-catch blocks in all service methods
- Detailed SLF4J logging (info, debug, error levels)
- Fallback responses when AI parsing fails
- HTTP error status codes propagated
- RuntimeException with user-friendly messages

### Frontend
- RxJS error handling in ApiService
- User-friendly error messages displayed
- Loading states during API calls
- Retry logic for transient failures
- Toast notifications (via Material snackbar)

## Testing Strategy

### Backend Testing
- JUnit 5 test framework
- Spring Boot Test support
- Mock services for unit tests
- Integration tests for controllers

### Frontend Testing
- Jasmine + Karma (Angular default)
- Component unit tests
- Service unit tests
- E2E tests with Protractor/Playwright

## Deployment Considerations

### Frontend Build
```bash
npm run build
# Output: dist/qe-ai-tool/
# Serve with nginx, Apache, or any static host
```

### Backend Build
```bash
mvn clean package
# Output: target/qe-ai-tool-1.0.0-SNAPSHOT.jar
java -jar target/qe-ai-tool-1.0.0-SNAPSHOT.jar
```

### Environment Variables
- `ANTHROPIC_API_KEY`: Required for AI features
- `SERVER_PORT`: Optional (default 8080)
- `ANTHROPIC_MODEL`: Optional (default claude-sonnet-4-20250514)

## Security Considerations

1. **API Key Protection**:
   - Never commit API keys to version control
   - Use environment variables
   - Masked display in UI
   - Backend validates key presence

2. **CORS**:
   - Restricted to localhost:4200 in development
   - Should be configured for production domain

3. **Input Validation**:
   - `@NotBlank`, `@NotEmpty` annotations on request models
   - Frontend form validation
   - XSS protection via Angular sanitization

4. **Rate Limiting**:
   - Consider adding rate limiting for API endpoints
   - Anthropic API has its own rate limits

## Performance Optimizations

### Frontend
- **Lazy loading**: All routes lazy-loaded
- **OnPush change detection**: Can be added to components
- **Code splitting**: Automatic via Angular build
- **Bundle size**: ~3.09 MB initial, lazy chunks for features

### Backend
- **Connection pooling**: OkHttp reuses connections
- **Timeout management**: 120s for AI API calls
- **Async processing**: Can be added with @Async
- **Caching**: Can add Redis for repeated prompts

## Future Enhancements

### Potential Features
1. **Test execution integration**: Run generated tests and show results
2. **CI/CD integration**: Jenkins, GitHub Actions, GitLab CI
3. **Test data generation**: Generate test data for scenarios
4. **Visual regression testing**: Screenshot comparison
5. **Performance metrics**: Track test execution times
6. **Team collaboration**: Share scenarios, comment, review
7. **Version control**: Git integration for test scenarios
8. **Reporting**: Custom test reports with charts
9. **Multi-language support**: i18n for UI
10. **Database persistence**: Store scenarios, history

### Technical Improvements
1. **WebSocket**: Real-time AI generation progress
2. **Streaming responses**: Stream Claude responses token-by-token
3. **Batch processing**: Generate multiple scenarios in parallel
4. **Export formats**: PDF, Excel, Word documents
5. **Import**: Parse existing test cases from tools (Jira, TestRail)
6. **AI model selection**: Support multiple AI providers (OpenAI, Gemini, local models)
7. **Prompt templates**: User-customizable prompt templates
8. **Test prioritization**: AI-based risk analysis

## Code Quality

### Backend
- **Lombok**: Reduces boilerplate (@Data, @Builder, @RequiredArgsConstructor)
- **SLF4J**: Consistent logging throughout
- **Builder pattern**: All model classes
- **Validation**: Bean validation on all request models
- **Immutability**: Services are stateless

### Frontend
- **TypeScript strict mode**: Type safety
- **RxJS**: Reactive programming for async operations
- **Dependency injection**: Angular DI for services
- **Component isolation**: Each component self-contained
- **Reusable models**: Shared TypeScript interfaces

## Known Limitations

1. **AI API dependency**: Requires Anthropic API key and internet connection
2. **No persistence**: Test scenarios not saved to database
3. **No authentication**: Open access (add auth for production)
4. **Single user**: No multi-user support or collaboration
5. **Mock execution**: Doesn't actually run generated tests
6. **Limited frameworks**: Only 4 frameworks supported
7. **No version control**: Test scenarios not versioned

## Summary

This is a **production-ready MVP** of an AI-powered QE tool with:
- ✅ Clean, modern architecture (Angular 16 + Spring Boot 2.7)
- ✅ Beautiful dark-themed UI with Material Design
- ✅ Comprehensive AI integration (Anthropic Claude)
- ✅ 5 major features fully implemented
- ✅ 4 automation frameworks supported
- ✅ Export capabilities (CSV, JSON, code files)
- ✅ Responsive design
- ✅ Error handling and fallbacks
- ✅ ~4,300 lines of well-structured code

The codebase demonstrates best practices in both Angular and Spring Boot development, with modern Java 21 features (text blocks, switch expressions, var, List.of()) throughout the backend.
