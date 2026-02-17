# QE AI Tool - Intelligent Test Engineering Platform

An AI-powered Quality Engineering platform that generates test scenarios, categorizes tests, creates automation scripts, and visualizes coverage — all from natural language requirements.

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Frontend (Angular 16)              │
│  ┌──────────┬────────────┬──────────┬─────────────┐ │
│  │Dashboard │Test Gen    │Automation│Coverage     │ │
│  │          │& Categorize│Generator │Flowchart    │ │
│  └──────────┴────────────┴──────────┴─────────────┘ │
│          Angular Material + Custom Dark Theme        │
└──────────────────────┬──────────────────────────────┘
                       │ REST API (JSON)
┌──────────────────────┴──────────────────────────────┐
│               Backend (Spring Boot 2.7)              │
│  ┌──────────────────────────────────────────────┐   │
│  │ Controllers: Test, Automation, Framework      │   │
│  │ Services: TestGeneration, Automation,         │   │
│  │           Flowchart, OpenAI                   │   │
│  │ Models: TestScenario, AutomationRequest, etc. │   │
│  └──────────────────────────────────────────────┘   │
│                    OkHttp → OpenAI API               │
└─────────────────────────────────────────────────────┘
```

## Features

### 1. Test Scenario Generator
- Input application requirements in natural language
- AI generates comprehensive test scenarios with steps and expected results
- Each scenario includes priority, category, and tags

### 2. Test Categorization
- Kanban board view (Jira/Trello-style) for organizing tests
- Auto-categorize into: **Smoke**, **Functional**, **Regression**, **Performance**, **Sanity**
- Table view and statistics view with visual charts
- Drag and reclassify tests between categories

### 3. Automation Code Generator
Supports 4 frameworks:
| Framework | Library | Language |
|-----------|---------|----------|
| **Robot Framework** | robotframework-browser (Playwright) | Robot |
| **Jest** | Playwright | TypeScript |
| **Cucumber** | Selenium + WebDriverManager | Gherkin + Java |
| **Newman** | Postman Collections | JSON |

### 4. Automation Script Generator
- Define page elements with names, types, XPaths, CSS selectors
- Auto-suggest locator strategies based on element type
- Generate complete automation scripts with:
  - Page Object Model pattern
  - Multiple locator strategies
  - Wait strategies and assertions
  - Error handling and screenshots

### 5. Automation Coverage Flowchart
- Visualize test coverage using **Mermaid.js** flowcharts
- Module-level coverage percentages
- Test type distribution charts
- Coverage gap analysis and recommendations

## Prerequisites

- **Node.js** 18+ (for Angular frontend)
- **Java** 21+ (for Spring Boot backend)
- **Maven** 3.6+ (for building backend)
- **OpenAI API Key** (for AI-powered generation)

## Quick Start

### Backend

```bash
cd backend

# Set your OpenAI API key
export OPENAI_API_KEY=sk-your-key-here

# Build and run
mvn spring-boot:run
```
Backend runs on http://localhost:8080

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
ng serve
# OR
npm start
```
Frontend runs on http://localhost:4200

## Configuration

### Backend (application.properties)
```properties
server.port=8080
openai.api.key=${OPENAI_API_KEY:sk-placeholder}
openai.api.url=https://api.openai.com/v1/chat/completions
openai.model=gpt-4
```

### Frontend (environment.ts)
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api'
};
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/tests/generate` | Generate test scenarios from requirements |
| POST | `/api/tests/categorize` | Re-categorize existing test scenarios |
| POST | `/api/automation/generate` | Generate automation framework code |
| POST | `/api/automation/script` | Generate scripts with XPaths/selectors |
| POST | `/api/coverage/flowchart` | Generate coverage flowchart |
| GET | `/api/frameworks` | List supported frameworks |
| GET | `/api/frameworks/{name}/template` | Get framework starter template |
| GET | `/api/health` | Health check |

## Tech Stack

- **Frontend**: Angular 16, Angular Material, SCSS, Mermaid.js, highlight.js
- **Backend**: Spring Boot 3.3, Java 21, OkHttp, Jackson, Lombok
- **AI**: OpenAI GPT-4 API
- **Styling**: Custom dark theme with CSS variables

## Project Structure

```
qe/
├── frontend/                    # Angular application
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── test-generator/
│   │   │   │   ├── test-categorization/
│   │   │   │   ├── automation-generator/
│   │   │   │   ├── script-generator/
│   │   │   │   ├── coverage-flowchart/
│   │   │   │   ├── sidebar/
│   │   │   │   └── settings/
│   │   │   ├── models/
│   │   │   ├── services/
│   │   │   ├── app.component.*
│   │   │   └── app.routes.ts
│   │   ├── environments/
│   │   ├── styles.scss
│   │   ├── main.ts
│   │   └── index.html
│   ├── angular.json
│   ├── package.json
│   └── tsconfig.json
│
├── backend/                     # Spring Boot application
│   ├── src/main/java/com/qeai/
│   │   ├── controller/
│   │   ├── service/
│   │   ├── model/
│   │   ├── config/
│   │   └── QeAiToolApplication.java
│   ├── src/main/resources/
│   │   └── application.properties
│   └── pom.xml
│
└── README.md
```
