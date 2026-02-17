// ============================================================
// QE AI Tool — Domain Models
// ============================================================

// ---------- Test Generation ----------

export interface TestScenario {
  id: string;
  title: string;
  description: string;
  category: string;  // smoke | functional | regression | performance | sanity
  priority: string;  // high | medium | low
  steps: string[];
  expectedResult: string;
  tags?: string[];
}

export interface TestGenerationRequest {
  requirements: string;
  applicationName: string;
  moduleName: string;
  additionalContext?: string;
  customPrompt?: string;
}

export interface TestGenerationResponse {
  scenarios: TestScenario[];
  summary: string;
  categorizedTests?: { [key: string]: TestScenario[] };
}

// ---------- Automation Code Generation ----------

export interface AutomationRequest {
  framework: string;
  scenarios?: TestScenario[];
  testScenario: string;
  language: string;
  applicationUrl?: string;
  technology?: string;
  pageUrl?: string;
  elementSelectors?: Record<string, string>;
  additionalContext?: string;
  customPrompt?: string;
}

export interface AutomationResponse {
  code: string;
  language: string;
  framework: string;
  dependencies?: string[];
  instructions?: string;
  fileName?: string;
}

// ---------- Script Generation ----------

export interface ElementInfo {
  selector: string;
  type: string;
  name?: string;
  label?: string;
  placeholder?: string;
  value?: string;
  /** XPath locator for the element */
  xpath?: string;
  /** CSS selector for the element */
  cssSelector?: string;
  /** Element ID attribute */
  id?: string;
  /** Optional description */
  description?: string;
}

export interface ScriptGenerationRequest {
  pageUrl: string;
  action: string;
  framework: string;
  language: string;
  elements?: ElementInfo[];
  additionalInstructions?: string;
  /** Optional page description for context */
  pageDescription?: string;
  customPrompt?: string;
}

// ---------- Postman Generation ----------

export interface PostmanGenerationRequest {
  inputType: 'endpoint' | 'swagger';
  endpointUrl?: string;
  httpMethod?: string;
  requestBodyExample?: string;
  headersJson?: string;
  authType?: 'none' | 'bearer' | 'basic' | 'apikey';
  authValue?: string;
  swaggerJson?: string;
  baseUrl?: string;
  additionalInstructions?: string;
}

// ---------- Coverage Flowchart ----------

export interface FlowchartRequest {
  feature: string;
  testScenarios?: string;
  format?: 'mermaid' | 'plantuml';
  customPrompt?: string;
}

export interface FlowchartResponse {
  flowchart: string;
  format: string;
  description: string;
  coveragePercentage?: number;
  uncoveredPaths?: string[];
}

// ---------- Framework Info ----------

export interface FrameworkInfo {
  name: string;
  displayName: string;
  description: string;
  language: string;
  icon: string;
}

// ---------- Categorization ----------

export interface CategorizedTests {
  category: string;
  count: number;
  scenarios: TestScenario[];
}

export interface CategorizationRequest {
  testCases: string;
  categories?: string[];
}

export interface CategorizationResponse {
  categorized: CategorizedTests[];
  summary: string;
  totalCount: number;
}

// ---------- Settings ----------

export interface AppSettings {
  apiKey?: string;
  defaultFramework: string;
  defaultLanguage: string;
  theme: 'dark' | 'light';
  maxScenarios: number;
  includeEdgeCasesByDefault: boolean;
  includeNegativeTestsByDefault: boolean;
}
